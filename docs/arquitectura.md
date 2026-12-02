# Arquitectura de SIPA

SIPA es una aplicación web de tres capas desplegada con Docker Compose.

## Diagrama de componentes

```mermaid
flowchart LR
    U[Usuario<br/>navegador] -->|HTTP :3000| FE

    subgraph FE[Contenedor sipa_frontend]
        NG[nginx] --> SPA[React SPA<br/>módulos por rol]
    end

    SPA -->|fetch JSON / FormData<br/>Authorization: Bearer JWT<br/>:8000| API

    subgraph BE[Contenedor sipa_backend]
        API[FastAPI<br/>CORS + cabeceras de seguridad] --> SEC[core/security<br/>JWT, bcrypt, require_role]
        API --> MOD[app/modules/*<br/>router → crud/services → schemas]
        MOD --> ORM[SQLAlchemy 2<br/>app/models.py]
        MOD --> FS[(evidencias/ y uploads/<br/>volúmenes)]
        MOD --> SMTP[[Servidor SMTP<br/>recuperación de contraseña]]
    end

    ORM -->|psycopg2 :5432| DB

    subgraph DBC[Contenedor sipa_db]
        DB[(PostgreSQL 16<br/>esquema etapa_productiva)]
    end

    ALE[Alembic<br/>migrations/] -.->|alembic upgrade head| DB
```

## Capas del backend

Cada módulo de `backend/app/modules/` sigue la misma estructura:

| Archivo | Responsabilidad |
|---|---|
| `router.py` | Endpoints HTTP, validación de rol con `require_role(...)`, códigos de respuesta. |
| `schemas.py` | Modelos Pydantic de entrada y salida (validaciones de formato, contraseñas, documentos). |
| `crud.py` | Consultas y escrituras con SQLAlchemy. |
| `services.py` | Reglas de negocio que combinan varias operaciones (correo, cálculos, estados). |

Módulos: `auth`, `usuarios`, `empresas`, `modalidades`, `programas_fichas`, `centros_formacion`, `procesos`, `instructor`, `instructores_ep`, `bitacoras`, `seguimientos`, `charlas`, `novedades`, `observaciones`, `certificados`, `cartas_presentacion`, `f165`, `notificaciones`, `alertas`, `dashboards`, `reportes`, `importacion`, `busqueda`, `auditoria`.

## Seguridad

- Autenticación con JWT (HS256, 60 min) firmado con `SECRET_KEY` (obligatoria, ≥ 32 caracteres).
- Contraseñas con bcrypt; política de fortaleza común (`validar_fortaleza_password`) en registro, recuperación y cambio de contraseña.
- Autorización por rol en cada endpoint (`app/core/constants.py`: ADMIN, COORDINADOR, INSTRUCTOR, APRENDIZ, APOYO_ADMINISTRATIVO, CONSULTA).
- Recuperación de contraseña con código de 6 dígitos de un solo uso, vigencia de 5 minutos e intentos limitados.
- Validación de archivos subidos por tipo MIME y tamaño (`app/core/file_validation.py`).

## Modelo de datos (núcleo)

24 tablas en el esquema `etapa_productiva`. El centro del modelo es el proceso de etapa productiva de cada aprendiz:

```mermaid
erDiagram
    ROLES ||--o{ USUARIOS : tiene
    PROGRAMAS_FORMACION ||--o{ FICHAS : agrupa
    FICHAS ||--o{ PROCESOS_ETAPA_PRODUCTIVA : contiene
    USUARIOS ||--o{ PROCESOS_ETAPA_PRODUCTIVA : "aprendiz / instructor"
    MODALIDADES_EP ||--o{ PROCESOS_ETAPA_PRODUCTIVA : define
    EMPRESAS ||--o{ PROCESOS_ETAPA_PRODUCTIVA : recibe
    EMPRESAS ||--o{ COORDINADORES_EMPRESA : tiene
    PROCESOS_ETAPA_PRODUCTIVA ||--o{ BITACORAS : registra
    PROCESOS_ETAPA_PRODUCTIVA ||--o{ REUNIONES_SEGUIMIENTO : "momentos"
    PROCESOS_ETAPA_PRODUCTIVA ||--o{ NOVEDADES_PROCESO : reporta
    PROCESOS_ETAPA_PRODUCTIVA ||--o{ CHECKLIST_DOCUMENTOS_PROCESO : exige
    BITACORAS ||--o{ BITACORA_EVIDENCIAS : adjunta
    EVIDENCIAS_ARCHIVOS ||--o{ BITACORA_EVIDENCIAS : es
    CHARLAS ||--o{ ASISTENCIAS_CHARLAS : registra
```

Las migraciones están en `backend/migrations/versions` (0001 → 0007). Reglas de uso: [`ALEMBIC.md`](ALEMBIC.md).

## Frontend

- `src/core/api/client.js`: cliente HTTP único (agrega el token, maneja 401, envía FormData sin forzar `Content-Type`, traduce errores 422 de FastAPI).
- `src/core/services/*`: servicios por recurso que usan el cliente.
- `src/modules/<rol>/pages`: pantallas por rol; `src/modules/shared`: layouts, componentes y páginas comunes.

## Flujo principal (ejemplo: revisión de bitácora, RF-081)

```mermaid
sequenceDiagram
    actor A as Aprendiz
    actor I as Instructor
    participant FE as React
    participant API as FastAPI
    participant DB as PostgreSQL
    A->>FE: Diligencia y envía bitácora
    FE->>API: POST /bitacoras {enviar: true}
    API->>DB: INSERT bitácora (ENVIADA, fecha_envio)
    I->>FE: Revisar → Aprobar / Devolver
    FE->>API: PATCH /bitacoras/{id}/evaluar
    API->>API: require_role + instructor del proceso
    API->>DB: UPDATE estado, retroalimentación, fecha_revision
    API-->>FE: bitácora actualizada
```
