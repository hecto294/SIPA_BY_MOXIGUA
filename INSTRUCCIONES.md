# Implementación RF-081 y RNF-056

## Qué se resolvió

### RF-081 — Aprobar bitácora o devolverla con observaciones (Instructor)

**Problema:** `PATCH /bitacoras/{id}/observacion` no guardaba nada (campo inexistente / sin endpoint) y no había acción de aprobar.

**Solución:**
1. Endpoint `PATCH /bitacoras/{id}/observacion` que:
   - Guarda el texto en `instructor_retroalimentacion`
   - Asigna `fecha_revision`
   - Cambia el estado a `APROBADA` o `CON_OBSERVACIONES`
2. Endpoint alterno `POST /bitacoras/{id}/evaluar` con estado obligatorio.
3. Frontend: el modal de “Observación” en **Bitácoras por bimestre** ahora llama al backend (botones **Aprobar** y **Devolver con observaciones**).

### RNF-056 — Tratamiento de datos personales (Ley 1581 de 2012)

**Problema:** No había aviso de tratamiento ni consentimiento.

**Solución:**
1. Página pública `/politica-tratamiento-datos` con la política, finalidades, derechos y **canal de consultas/reclamos**.
2. Checkbox obligatorio de autorización en el registro.
3. Backend `POST /auth/register` valida `acepta_tratamiento_datos` y guarda la marca en `preferencias_ui`.

---

## Archivos a copiar en tu proyecto

Copia estos archivos **sobre** los del repo (respeta las rutas):

### Backend
```
backend/app/modules/bitacoras/schemas.py
backend/app/modules/bitacoras/router.py
backend/app/modules/auth/schemas.py
backend/app/modules/auth/router.py
backend/app/modules/usuarios/schemas.py   (opcional: campo acepta_tratamiento_datos)
```

### Frontend
```
frontend/src/core/api/endpoints.js
frontend/src/core/services/bitacoraService.js
frontend/src/modules/instructor/pages/BitacorasPorBimestre.jsx
frontend/src/modules/auth/pages/Register.jsx
frontend/src/modules/shared/pages/PoliticaTratamientoDatos.jsx   ← NUEVO
frontend/src/routes/AppRouter.jsx
```

---

## Cómo aplicarlos en Visual Studio Code (terminal)

Desde la **raíz del proyecto** (carpeta que contiene `backend/` y `frontend/`):

```bash
# 1) Asegúrate de estar en la raíz del repo
pwd

# 2) Copia los archivos (ajusta la ruta ORIGEN a donde descargaste esta carpeta "implementacion")
# Ejemplo si descomprimiste/copiaste la carpeta implementacion junto al proyecto:

cp implementacion/backend/app/modules/bitacoras/schemas.py backend/app/modules/bitacoras/schemas.py
cp implementacion/backend/app/modules/bitacoras/router.py  backend/app/modules/bitacoras/router.py
cp implementacion/backend/app/modules/auth/schemas.py      backend/app/modules/auth/schemas.py
cp implementacion/backend/app/modules/auth/router.py       backend/app/modules/auth/router.py
cp implementacion/backend/app/modules/usuarios/schemas.py  backend/app/modules/usuarios/schemas.py

cp implementacion/frontend/src/core/api/endpoints.js                              frontend/src/core/api/endpoints.js
cp implementacion/frontend/src/core/services/bitacoraService.js                   frontend/src/core/services/bitacoraService.js
cp implementacion/frontend/src/modules/instructor/pages/BitacorasPorBimestre.jsx  frontend/src/modules/instructor/pages/BitacorasPorBimestre.jsx
cp implementacion/frontend/src/modules/auth/pages/Register.jsx                   frontend/src/modules/auth/pages/Register.jsx
cp implementacion/frontend/src/routes/AppRouter.jsx                              frontend/src/routes/AppRouter.jsx

# Archivo NUEVO
mkdir -p frontend/src/modules/shared/pages
cp implementacion/frontend/src/modules/shared/pages/PoliticaTratamientoDatos.jsx frontend/src/modules/shared/pages/PoliticaTratamientoDatos.jsx
```

### Reiniciar servicios

```bash
# Backend (desde backend/)
# Si usas uvicorn:
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Frontend (desde frontend/)
npm run dev
```

---

## Cómo probar RF-081

1. Inicia sesión como **Instructor**.
2. Ve a **Bitácoras por bimestre** de un aprendiz.
3. En una bitácora con ID real (que exista en BD y esté en estado `ENVIADA`):
   - Clic en el botón de observación.
   - Escribe texto y elige **Devolver con observaciones** → estado `CON_OBSERVACIONES`, texto en `instructor_retroalimentacion`, `fecha_revision` llena.
   - O elige **Aprobar** → estado `APROBADA`.

Prueba con API (token de instructor):

```bash
curl -X PATCH "http://localhost:8000/bitacoras/1/observacion" \
  -H "Authorization: Bearer TU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"observacion":"Falta adjuntar evidencia del mes","estado":"CON_OBSERVACIONES"}'
```

```bash
curl -X PATCH "http://localhost:8000/bitacoras/1/observacion" \
  -H "Authorization: Bearer TU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"observacion":null,"estado":"APROBADA"}'
```

---

## Cómo probar RNF-056

1. Abre `/politica-tratamiento-datos` → debe mostrar la política y el canal de reclamos.
2. En `/register`:
   - Sin marcar el checkbox → no permite registrar.
   - Marcando el checkbox → envía `acepta_tratamiento_datos: true`.
3. En BD, el usuario nuevo debe tener en `preferencias_ui` algo como:
   `{"acepta_tratamiento_datos": true, "acepta_tratamiento_datos_fecha": "...", "politica_version": "2025-12"}`.

**Responsable de consultas y reclamos (documentado en la política):**
- Correo: protecciondatos@sena.edu.co
- Coordinación de Etapa Productiva del centro de formación

> Ajusta el correo/contacto real de tu centro si es diferente.

---

## Notas

- No se requiere migración de BD: se usan columnas ya existentes (`instructor_retroalimentacion`, `fecha_revision`, `estado`) y el JSON `preferencias_ui`.
- Solo roles de seguimiento (Admin, Coordinador, Instructor) pueden evaluar bitácoras.
- Si la bitácora está en `BORRADOR`, el endpoint responde 400 (solo se evalúan enviadas).
