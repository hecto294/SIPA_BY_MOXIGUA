# Registro de defectos — SIPA

Ciclo de cada defecto: **detectado** (prueba que falla) → **registrado** → **corregido** (commit) → **re-ejecutado** (la misma prueba pasa) → **cerrado**.

> Los commits se citan por su título porque el identificador (hash) cambia al aplicarlos sobre `develop`. Al subirlos, registrar cada defecto como issue en GitHub y agregar el número aquí (columna *Issue*).

## Resumen

| ID | Título | Severidad | Módulo | Estado | Issue |
|---|---|---|---|---|---|
| DEF-01 | El instructor no podía aprobar ni devolver bitácoras (RF-081) | Alta | Bitácoras | Cerrado | #53 |
| DEF-02 | Las subidas de archivos se enviaban como JSON | Crítica | Frontend / cliente HTTP | Cerrado | #54 |
| DEF-03 | Las pruebas del backend compartían datos y usaban otra base | Media | Pruebas | Cerrado | #55 |
| DEF-04 | Prueba de login fallida con un dato inválido para el formulario | Baja | Pruebas frontend | Cerrado | #56 |
| DEF-05 | Cambio de contraseña aceptaba contraseñas débiles | Alta | Autenticación | Cerrado | #57 |
| DEF-06 | La configuración de ESLint no cargaba | Baja | Herramientas | Cerrado | #58 |
| DEF-07 | Ruta `GET /dashboards/instructor` declarada dos veces | Baja | Dashboards | Cerrado | #59 |
| DEF-08 | Mensajes de la política de contraseñas con tildes dañadas | Media | Usuarios / Autenticación | Cerrado | #60 |
| DEF-09 | Dashboards responden 500 si hay documentos en el checklist | Alta | Dashboards | Cerrado | #__ |
| DEF-10 | `package-lock.json` del frontend con marcas de conflicto de git | Media | Frontend / build | Cerrado | #__ |

Totales: 10 registrados, 10 cerrados, 0 abiertos. 1 crítico, 3 altos, 3 medios, 3 bajos.

---

## DEF-01 — El instructor no podía aprobar ni devolver bitácoras (RF-081)

| Campo | Detalle |
|---|---|
| Severidad | Alta: el RF-081 no se podía cumplir |
| Detectado por | `test_proceso_flow::test_flujo_completo_proceso` (404 en `/bitacoras/{id}/evaluar`) |
| Pasos para reproducir | 1) Aprendiz envía una bitácora. 2) Instructor del proceso llama `PATCH /bitacoras/{id}/evaluar` con `{"estado": "APROBADA"}`. |
| Esperado | 200 y la bitácora queda APROBADA con fecha de revisión. Para devolverla (CON_OBSERVACIONES) se exige retroalimentación. |
| Obtenido | 404: el endpoint no existía. Además `PATCH /{id}/observacion` respondía 200 pero no guardaba nada (escribía un atributo que no es columna) y el instructor veía bitácoras en BORRADOR. |
| Corrección | Commit *fix(bitacoras): el instructor puede aprobar o devolver una bitácora (RF-081)*: nuevo endpoint con validación de rol y de instructor del proceso, retroalimentación obligatoria al devolver, `/observacion` guarda en `instructor_retroalimentacion`, se ocultan los borradores al instructor y la pantalla *Bitácoras por bimestre* tiene el botón **Revisar** (Aprobar / Devolver). |
| Re-ejecución | Antes: 8 pruebas fallaban (7 de `test_bitacoras_evaluacion.py` + el flujo completo). Después: 8/8 pasan. Casos CP-BIT-01 a 07 y CP-PRO-01. |

## DEF-02 — Las subidas de archivos se enviaban como JSON

| Campo | Detalle |
|---|---|
| Severidad | Crítica: dejaban de funcionar todas las subidas (evidencias, avatares, cargas masivas, certificados) |
| Introducido en | Commit 9716189 (27-nov-2026): el cliente HTTP aplicaba `JSON.stringify` y `Content-Type: application/json` a todo cuerpo, incluido `FormData` |
| Pasos para reproducir | Subir cualquier archivo desde la aplicación (por ejemplo una evidencia o la carga masiva de usuarios). |
| Esperado | La petición sale como `multipart/form-data` con el archivo. |
| Obtenido | El backend recibía `{}` en JSON y respondía 422. |
| Corrección | Commit 3064d74 (PR #51, ya en `develop`): el cliente detecta `FormData`, lo envía tal cual y deja que el navegador ponga el `Content-Type`. |
| Re-ejecución | Prueba de regresión `frontend/src/core/api/client.test.js`: con el cliente de 9716189, 2 de 4 pruebas fallan; con el actual, 4/4 pasan (hoy son 8 pruebas en el archivo). Caso CP-FE-01. |

## DEF-03 — Las pruebas del backend compartían datos y usaban otra base

| Campo | Detalle |
|---|---|
| Severidad | Media: la suite no era confiable (resultados distintos según el orden) |
| Detectado por | Ejecución completa de `pytest`: 29/30 con fallos intermitentes |
| Obtenido | Una prueba dejaba al admin inactivo y la siguiente fallaba; el programa `TEST01` quedaba duplicado; `test_integration_s6.py` creaba su propia conexión al puerto 5433; faltaba `pytest-mock` en `requirements.txt`; los mensajes esperados no coincidían con la API (*Credenciales incorrectas*, *Usuario inactivo*). |
| Corrección | Commit *fix(tests): aislar las pruebas del backend en una base de pruebas separada*: base `sipa_test` que se crea sola, cada prueba dentro de una transacción que se revierte, fixtures compartidas y dependencia agregada. |
| Re-ejecución | Suite estable: 37/37 en ese momento; hoy 60/60. |

## DEF-04 — Prueba de login fallida con un dato inválido para el formulario

| Campo | Detalle |
|---|---|
| Severidad | Baja (solo afecta a la prueba) |
| Detectado por | `Login.test.jsx` › *should show an error message when login fails* |
| Obtenido | La prueba escribía la contraseña `wrong` (5 caracteres); el formulario exige mínimo 6, el botón quedaba deshabilitado y nunca se mostraba el error. |
| Corrección | Commit *test(frontend): regresión de subidas con FormData y arreglo de Login.test*: dato de prueba `Incorrecta1`. |
| Re-ejecución | 3/3 pruebas de Login pasan. Caso CP-FE-05. |

## DEF-05 — Cambio de contraseña aceptaba contraseñas débiles

| Campo | Detalle |
|---|---|
| Severidad | Alta (seguridad): la política de contraseñas se podía saltar desde *Mi perfil* |
| Detectado por | `test_auth_recuperacion::test_cambiar_password_rechaza_password_debil` |
| Pasos para reproducir | Usuario autenticado → `POST /auth/cambiar-password` con `{"password_actual": "<la actual>", "password_nueva": "123456"}` |
| Esperado | 422, igual que en el registro y en la recuperación de contraseña (mínimo 8, mayúscula, minúscula, número y símbolo). |
| Obtenido | 200: la contraseña `123456` quedaba guardada. `PasswordChange` solo pedía 6 caracteres. |
| Corrección | Commit *fix(auth): DEF-05 validar fortaleza de la contraseña al cambiarla*: `PasswordChange` usa `validar_fortaleza_password`; el formulario *Mi perfil* de los 5 roles pide mínimo 8. |
| Re-ejecución | Antes: 1 fallo, 21 pasan. Después: 22/22. Regresión también en Postman (CP-API-11, 422). |

## DEF-06 — La configuración de ESLint no cargaba

| Campo | Detalle |
|---|---|
| Severidad | Baja (herramientas): `npm run lint` terminaba con error y no revisaba nada |
| Obtenido | `ERR_PACKAGE_PATH_NOT_EXPORTED`: `eslint.config.js` importaba `eslint/config`, que solo existe en ESLint 9, pero el proyecto tiene ESLint 8.57. |
| Corrección | Commit *chore(lint): ESLint y Ruff configurados y sin errores*: configuración plana compatible. Al cargar aparecieron 45 errores reales (42 `try/catch` que solo relanzaban el error, 3 `catch` vacíos) que se corrigieron. |
| Re-ejecución | `npm run lint`: 0 errores, 49 avisos (registrados en la deuda técnica). |

## DEF-07 — Ruta `GET /dashboards/instructor` declarada dos veces

| Campo | Detalle |
|---|---|
| Severidad | Baja: FastAPI usaba la primera y la segunda era código muerto |
| Detectado por | Ruff (F811, redefinición de `dashboard_instructor`) |
| Corrección | Mismo commit de lint: se eliminó la definición duplicada. |
| Re-ejecución | CP-API-28 y CP-API-29 pasan (200 instructor, 403 aprendiz). |

## DEF-08 — Mensajes de la política de contraseñas con tildes dañadas

| Campo | Detalle |
|---|---|
| Severidad | Media: el usuario ve el error al registrarse, recuperar o cambiar la contraseña |
| Detectado por | Revisión del código al documentar la política; confirmado con `test_auth_recuperacion::test_mensaje_de_password_debil_se_lee_bien` |
| Pasos para reproducir | `POST /auth/restablecer-password` con una contraseña sin carácter especial (`Sinsimbolo1`). |
| Esperado | 422 con "La contraseña debe tener al menos un carácter especial". |
| Obtenido | "La contraseÃ±a debe tener al menos un carÃ¡cter especial": el archivo `usuarios/schemas.py` tenía el texto UTF-8 codificado dos veces (desde el commit c8fa5f7). |
| Corrección | Commit *fix(usuarios): DEF-08 mensajes de la política de contraseñas con tildes dañadas*: se recodificaron las 13 líneas afectadas. |
| Re-ejecución | Antes: la prueba falla. Después: pasa; suite del backend 60/60. Caso CP-AUT-11. |

## DEF-09 — Dashboards responden 500 si hay documentos en el checklist

| Campo | Detalle |
|---|---|
| Severidad | Alta: el panel inicial de admin, coordinador e instructor no cargaba ("Failed to fetch") |
| Detectado por | Prueba manual en otro equipo con datos reales; el navegador lo mostraba como error de CORS porque la respuesta 500 sale sin cabeceras CORS |
| Pasos para reproducir | Tener al menos un proceso con documentos en `checklist_documentos_proceso` y abrir `GET /dashboards/instructor` (o `/admin`, `/coordinador`). |
| Esperado | 200 con los indicadores del panel. |
| Obtenido | 500: `AttributeError: 'str' object has no attribute 'value'` en `dashboards/crud.py`. La columna `estado` es un ENUM de PostgreSQL que SQLAlchemy devuelve como texto, no como Enum de Python. |
| Por qué no lo detectaron las pruebas | Ninguna prueba creaba documentos de checklist antes de consultar los dashboards; la base de pruebas tenía el checklist vacío. |
| Corrección | Commit *fix(dashboards): DEF-09 …*: se usa el valor sin `.value` cuando ya es texto. |
| Re-ejecución | `tests/test_dashboards.py`: antes 2 fallos, después 2/2; suite completa 62/62. |

## DEF-10 — `package-lock.json` del frontend con marcas de conflicto de git

| Campo | Detalle |
|---|---|
| Severidad | Media: impide una instalación reproducible del frontend (`npm ci`), que es la que usa la integración continua |
| Detectado por | Al configurar GitHub Actions: `npm ci` respondía `EUSAGE … can only install with an existing package-lock.json`. El archivo tenía 16 bloques `<<<<<<< HEAD … >>>>>>>` y no era un JSON válido |
| Origen | Commit 28736f1 (29-oct-2026, merge de week-03): el conflicto del lockfile se fusionó sin resolver. No se notó porque el Dockerfile usa `npm install`, que regenera el lock |
| Corrección | Se regeneró `frontend/package-lock.json` con `npm install --package-lock-only` |
| Re-ejecución | `npm ci` instala 368 paquetes sin error; ESLint 0 errores, Vitest 14/14 y build correcto con el lock nuevo. El job *Frontend* del workflow lo verifica en cada push |
