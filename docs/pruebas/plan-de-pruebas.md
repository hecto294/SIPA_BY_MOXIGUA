# Plan de pruebas — SIPA (cierre de Trimestre 6)

| Campo | Valor |
|---|---|
| Proyecto | SIPA by Moxigua — seguimiento de la etapa productiva |
| Versión bajo prueba | rama `develop` + rama `docs/cierre-t6` |
| Responsables | Equipo SIPA (ver matriz de rotación en `docs/matriz-rotacion.md`) |
| Documentos relacionados | [Matriz de casos](matriz-casos-de-prueba.md) · [Reporte de ejecución](reporte-ejecucion.md) · [Registro de defectos](registro-defectos.md) · [Colección Postman](postman/README.md) |

## 1. Objetivo

Verificar que las funcionalidades críticas de SIPA cumplen los requerimientos funcionales y no funcionales acordados, detectar defectos antes de la entrega y dejar pruebas automáticas que se puedan repetir en cada cambio (regresión).

## 2. Alcance

**Dentro del alcance** (módulos críticos, priorizados por riesgo):

| Prioridad | Módulo | Por qué es crítico | RF relacionados |
|---|---|---|---|
| Alta | Autenticación y recuperación de contraseña | Puerta de entrada; maneja credenciales y códigos de un solo uso | RF de login, recuperación y cambio de contraseña |
| Alta | Autorización por rol | Un error expone datos de aprendices a otro rol | RNF de seguridad |
| Alta | Bitácoras (envío y revisión del instructor) | Es el seguimiento principal del aprendiz | RF-081 |
| Media | Usuarios (creación, validaciones, duplicados) | Origen de todos los datos | RF de gestión de usuarios |
| Media | Empresas (CRUD y desactivación) | Asignación del proceso | RF de empresas |
| Media | Subida de archivos (FormData, MIME, nombre) | Evidencias y avatares | RF de evidencias, RNF de seguridad |
| Baja | Dashboards | Solo lectura | RF de tableros |

**Fuera del alcance de esta iteración:** reportes PDF/Excel, importación masiva, F165, cartas de presentación, notificaciones y alertas (se prueban manualmente en la demo; quedan registrados en la deuda técnica), pruebas de carga y de accesibilidad.

## 3. Niveles y tipos de prueba

| Nivel | Herramienta | Qué valida | Ubicación |
|---|---|---|---|
| Unitarias | pytest, pytest-mock | Validaciones (`schemas`), seguridad (JWT, bcrypt), nombres de archivo, envío SMTP con el servidor simulado | `backend/tests/test_file_validation.py`, `test_mocks_s5.py`, `test_auth_recuperacion.py` |
| Integración (API + BD) | pytest + TestClient + PostgreSQL de pruebas | Endpoints reales contra la base, con permisos y reglas de negocio | `backend/tests/test_*.py` |
| Componentes frontend | Vitest + Testing Library + jsdom | Formulario de login, componente Input, cliente HTTP | `frontend/src/**/*.test.*` |
| API (caja negra) | Postman / Newman | Contrato HTTP: códigos, mensajes, permisos y tiempos | `docs/pruebas/postman/` |
| Extremo a extremo | Playwright | Recorrido real en el navegador por rol | `e2e/tests/` |
| Estático | Ruff (backend), ESLint (frontend) | Errores de código, imports y variables sin uso | `backend/pyproject.toml`, `frontend/eslint.config.js` |

Cada módulo crítico tiene **casos positivos** (flujo correcto) y **negativos** (datos inválidos, duplicados, sin token, rol sin permiso, recurso inexistente, estado no permitido). El detalle está en la matriz.

## 4. Ambiente de pruebas

Las pruebas **no** usan la base de desarrollo:

| Ambiente | Base de datos | Uso |
|---|---|---|
| Desarrollo | `sipa_db` (contenedor `sipa_db`, puerto 5434) | Trabajo diario y demo |
| Pruebas automáticas | `sipa_test` (mismo servidor, se crea sola) | pytest. Cada prueba corre dentro de una transacción que se revierte al final, así los datos de una prueba no afectan a otra |
| Pruebas de API | `sipa_postman` (se recrea con `seed_postman.py`) | Newman / Postman |

Configuración: variable `TEST_DATABASE_URL` (ver `backend/.env.example`). Usuarios de prueba: `admin@test.com`, `instructor@test.com`, `aprendiz@test.com` con contraseñas que cumplen la política (`Admin123!`, etc.). Los servicios externos (SMTP) se simulan con `pytest-mock`; no se envían correos reales.

## 5. Criterios

**De entrada:** el código compila (`npm run build`), las migraciones aplican (`alembic upgrade head`) y la base de pruebas está disponible.

**De salida (aceptación de la iteración):**

- 100 % de los casos de la matriz ejecutados; 0 defectos de severidad crítica o alta abiertos.
- Suite del backend y del frontend en verde.
- Cobertura del backend ≥ piso configurado (45 %) y de los módulos críticos de autenticación ≥ 75 %. Meta del proyecto: 70 % global (ver deuda técnica).
- Ruff sin errores y ESLint con 0 errores.

**De suspensión:** si la base de pruebas no está disponible o falla el build, se detiene la ejecución y se registra el bloqueo.

## 6. Gestión de defectos

Todo fallo encontrado se registra en [registro-defectos.md](registro-defectos.md) (y como issue en GitHub) con: identificador `DEF-xx`, severidad, pasos para reproducir, resultado esperado y obtenido, commit de la corrección y re-ejecución de la prueba que lo detectó. Cada corrección se acompaña de una prueba de regresión que falla antes del arreglo y pasa después.

Severidades: **Crítica** (bloquea un flujo principal o expone datos), **Alta** (un RF no se puede cumplir), **Media** (funciona con un rodeo o afecta a una validación), **Baja** (cosmético o de herramientas).

## 7. Cómo ejecutar

Ver la sección *Pruebas* del [README](../../README.md). Resumen:

```bash
cd backend && pytest                       # unitarias + integración + cobertura
cd frontend && npm test && npm run lint
cd docs/pruebas/postman && newman run SIPA.postman_collection.json -e SIPA-local.postman_environment.json
```

## 8. Riesgos

| Riesgo | Mitigación |
|---|---|
| Cobertura global baja (45 %) en módulos grandes (`usuarios`, `reportes`, `instructor`) | Priorizar pruebas por riesgo; subir el piso cada sprint |
| No hay integración continua: las pruebas dependen de que alguien las corra | Correr la suite antes de cada PR; agregar GitHub Actions (deuda técnica) |
| Datos de prueba que no cumplen restricciones de la base (checks, NOT NULL) | Fixtures que crean los datos completos y aislamiento por transacción |
