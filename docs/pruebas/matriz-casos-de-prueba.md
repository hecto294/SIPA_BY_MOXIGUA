# Matriz de casos de prueba — SIPA

Cada fila es un caso ejecutado. *Obtenido* es el resultado real de la última ejecución (ver [reporte de ejecución](reporte-ejecucion.md)). Los casos API se ejecutan con la colección Postman; los demás son pruebas automáticas de pytest o Vitest.

**Total: 55 casos** — positivos: 20, negativos: 35.

## 1. API (Postman / Newman)

| ID | Módulo | Tipo | Precondición | Datos de prueba | Pasos | Resultado esperado | Obtenido | Estado |
|---|---|---|---|---|---|---|---|---|
| CP-API-01 | Salud | Positivo | Backend arriba | — | GET /health | 200, status=ok | HTTP 200, aserciones OK | ✅ Pasa |
| CP-API-02 | Autenticación | Positivo | Usuario admin activo | admin@test.com / Admin123! | POST /auth/login | 200, JWT de 3 partes, sin password_hash | HTTP 200, aserciones OK | ✅ Pasa |
| CP-API-03 | Autenticación | Positivo | Usuario instructor activo | instructor@test.com / Instructor123! | POST /auth/login | 200 y token | HTTP 200, aserciones OK | ✅ Pasa |
| CP-API-04 | Autenticación | Positivo | Usuario aprendiz activo | aprendiz@test.com / Aprendiz123! | POST /auth/login | 200 y token | HTTP 200, aserciones OK | ✅ Pasa |
| CP-API-05 | Autenticación | Negativo | Usuario admin activo | admin@test.com / Incorrecta123! | POST /auth/login | 401 "Credenciales incorrectas" | HTTP 401, aserciones OK | ✅ Pasa |
| CP-API-06 | Autenticación | Negativo | — | noexiste@test.com | POST /auth/login | 401 con el mismo mensaje (no revela si el correo existe) | HTTP 401, aserciones OK | ✅ Pasa |
| CP-API-07 | Autenticación | Negativo | — | email = no-es-correo | POST /auth/login | 422 | HTTP 422, aserciones OK | ✅ Pasa |
| CP-API-08 | Autenticación | Positivo | Token de admin | Bearer válido | GET /auth/me | 200 y el correo del admin | HTTP 200, aserciones OK | ✅ Pasa |
| CP-API-09 | Autorización | Negativo | — | Sin cabecera Authorization | GET /auth/me | 401 | HTTP 401, aserciones OK | ✅ Pasa |
| CP-API-10 | Autorización | Negativo | Token de admin | Token con un carácter extra | GET /auth/me | 401 | HTTP 401, aserciones OK | ✅ Pasa |
| CP-API-11 | Cambio de contraseña | Negativo | Token de aprendiz | password_nueva = 123456 | POST /auth/cambiar-password | 422 (regresión DEF-05) | HTTP 422, aserciones OK | ✅ Pasa |
| CP-API-12 | Usuarios | Positivo | Token de admin | — | GET /usuarios/ | 200, lista con ≥ 3 usuarios | HTTP 200, aserciones OK | ✅ Pasa |
| CP-API-13 | Autorización | Negativo | Token de aprendiz | — | GET /usuarios/ | 403 | HTTP 403, aserciones OK | ✅ Pasa |
| CP-API-14 | Usuarios | Positivo | Token de admin | Correo único con mayúsculas, CC, Segura123!, rol 4 | POST /usuarios/ | 201, correo guardado en minúsculas | HTTP 201, aserciones OK | ✅ Pasa |
| CP-API-15 | Usuarios | Negativo | CP-API-14 ejecutado | Mismo correo | POST /usuarios/ | 400 "ya está registrado" | HTTP 400, aserciones OK | ✅ Pasa |
| CP-API-16 | Usuarios | Negativo | Token de admin | password = abcdefgh | POST /usuarios/ | 422 | HTTP 422, aserciones OK | ✅ Pasa |
| CP-API-17 | Usuarios | Negativo | Token de admin | tipo_documento = XX | POST /usuarios/ | 422 | HTTP 422, aserciones OK | ✅ Pasa |
| CP-API-18 | Usuarios | Positivo | CP-API-14 ejecutado | id creado | GET /usuarios/{id} | 200 con el mismo id | HTTP 200, aserciones OK | ✅ Pasa |
| CP-API-19 | Usuarios | Negativo | Token de admin | id = 999999 | GET /usuarios/999999 | 404 | HTTP 404, aserciones OK | ✅ Pasa |
| CP-API-20 | Empresas | Positivo | Token de admin | NIT único de 9 dígitos, razón social, ARL | POST /empresas | 201 en < 2 s | HTTP 201, aserciones OK | ✅ Pasa |
| CP-API-21 | Empresas | Negativo | CP-API-20 ejecutado | Mismo NIT | POST /empresas | 400 con mensaje sobre el NIT | HTTP 400, aserciones OK | ✅ Pasa |
| CP-API-22 | Empresas | Negativo | Token de admin | NIT = 12 | POST /empresas | 422 | HTTP 422, aserciones OK | ✅ Pasa |
| CP-API-23 | Autorización | Negativo | Token de aprendiz | Empresa válida | POST /empresas | 403 | HTTP 403, aserciones OK | ✅ Pasa |
| CP-API-24 | Empresas | Positivo | CP-API-20 ejecutado | — | GET /empresas | 200 e incluye la empresa creada | HTTP 200, aserciones OK | ✅ Pasa |
| CP-API-25 | Empresas | Positivo | CP-API-20 ejecutado | telefono = 6019999999 | PUT /empresas/{id} | 200 y teléfono actualizado | HTTP 200, aserciones OK | ✅ Pasa |
| CP-API-26 | Empresas | Positivo | Empresa sin procesos activos | — | DELETE /empresas/{id} | 204 (desactivación lógica) | HTTP 204, aserciones OK | ✅ Pasa |
| CP-API-27 | Empresas | Negativo | Token de admin | id = 999999 | DELETE /empresas/999999 | 404 | HTTP 404, aserciones OK | ✅ Pasa |
| CP-API-28 | Dashboards | Positivo | Token de instructor | — | GET /dashboards/instructor | 200 en < 2 s | HTTP 200, aserciones OK | ✅ Pasa |
| CP-API-29 | Autorización | Negativo | Token de aprendiz | — | GET /dashboards/instructor | 403 | HTTP 403, aserciones OK | ✅ Pasa |

## 2. Backend (pytest: integración y unitarias)

| ID | Módulo | Tipo | Precondición | Datos de prueba | Pasos | Resultado esperado | Obtenido | Estado | Prueba |
|---|---|---|---|---|---|---|---|---|---|
| CP-BIT-01 | Bitácoras (RF-081) | Positivo | Bitácora ENVIADA del proceso del instructor | estado=APROBADA | PATCH /bitacoras/{id}/evaluar | 200, estado APROBADA y fecha_revision | Igual al esperado | ✅ Pasa | `test_bitacoras_evaluacion::test_instructor_aprueba_bitacora` |
| CP-BIT-02 | Bitácoras (RF-081) | Negativo | Bitácora ENVIADA | estado=CON_OBSERVACIONES sin retroalimentación | PATCH /bitacoras/{id}/evaluar | 422, exige texto de al menos 5 caracteres | Igual al esperado | ✅ Pasa | `test_devolver_con_observaciones_exige_texto` |
| CP-BIT-03 | Bitácoras (RF-081) | Negativo | Bitácora en BORRADOR | estado=APROBADA | PATCH /bitacoras/{id}/evaluar | 400, un borrador no se evalúa | Igual al esperado | ✅ Pasa | `test_no_se_evalua_un_borrador` |
| CP-BIT-04 | Bitácoras (RF-081) | Negativo | Bitácora ENVIADA | estado=CUALQUIERA | PATCH /bitacoras/{id}/evaluar | 422 | Igual al esperado | ✅ Pasa | `test_estado_invalido_rechazado` |
| CP-BIT-05 | Bitácoras (RF-081) | Negativo | Instructor que no es el del proceso | estado=APROBADA | PATCH /bitacoras/{id}/evaluar | 403 | Igual al esperado | ✅ Pasa | `test_instructor_ajeno_no_puede_evaluar` |
| CP-BIT-06 | Bitácoras (RF-081) | Negativo | Token de aprendiz | estado=APROBADA | PATCH /bitacoras/{id}/evaluar | 403 | Igual al esperado | ✅ Pasa | `test_aprendiz_no_puede_evaluar` |
| CP-BIT-07 | Bitácoras | Positivo | Bitácora ENVIADA | observación de texto | PATCH /bitacoras/{id}/observacion | 200 y se guarda en instructor_retroalimentacion | Igual al esperado | ✅ Pasa | `test_observacion_se_guarda` |
| CP-PRO-01 | Proceso completo | Positivo | Roles, programa, ficha, modalidad | Datos válidos de proceso y bitácora | Crear proceso → enviar bitácora → evaluar | Cada paso responde 2xx | Igual al esperado | ✅ Pasa | `test_proceso_flow::test_flujo_completo_proceso` |
| CP-AUT-01 | Recuperación | Positivo | Usuario activo | correo registrado | POST /auth/recuperar-password | 200 y se envía el código (correo simulado) | Igual al esperado | ✅ Pasa | `test_auth_recuperacion::test_solicitar_codigo_envia_correo` |
| CP-AUT-02 | Recuperación | Negativo | — | correo no registrado | POST /auth/recuperar-password | Misma respuesta que un correo registrado | Igual al esperado | ✅ Pasa | `test_solicitar_codigo_correo_inexistente_misma_respuesta` |
| CP-AUT-03 | Recuperación | Negativo | Código recién pedido | mismo correo | POST /auth/recuperar-password dos veces | 429 | Igual al esperado | ✅ Pasa | `test_solicitar_codigo_dos_veces_seguidas_429` |
| CP-AUT-04 | Recuperación | Negativo | Código pedido | código errado varias veces | POST /auth/verificar-codigo | El código se bloquea al llegar al máximo de intentos | Igual al esperado | ✅ Pasa | `test_codigo_se_bloquea_tras_intentos_maximos` |
| CP-AUT-05 | Recuperación | Negativo | Código vencido (> 5 min) | código correcto | POST /auth/verificar-codigo | 400 | Igual al esperado | ✅ Pasa | `test_codigo_vencido_no_sirve` |
| CP-AUT-06 | Recuperación | Positivo | Código válido | Nueva contraseña fuerte | POST /auth/restablecer-password y login | 200; el código no sirve una segunda vez; login con la nueva | Igual al esperado | ✅ Pasa | `test_restablecer_password_y_login_con_la_nueva` |
| CP-AUT-07 | Cambio de contraseña | Negativo | Usuario autenticado | password_actual errada | POST /auth/cambiar-password | 400 | Igual al esperado | ✅ Pasa | `test_cambiar_password_con_actual_incorrecta` |
| CP-AUT-08 | Cambio de contraseña | Negativo | Usuario autenticado | password_nueva = 123456 | POST /auth/cambiar-password | 422 (DEF-05) | Igual al esperado | ✅ Pasa | `test_cambiar_password_rechaza_password_debil` |
| CP-AUT-09 | Avatar | Negativo | Usuario autenticado | archivo .txt | POST /auth/me/avatar | 400, solo imágenes | Igual al esperado | ✅ Pasa | `test_subir_avatar_rechaza_archivo_que_no_es_imagen` |
| CP-AUT-11 | Recuperación | Negativo | Código válido | Sinsimbolo1 (sin carácter especial) | POST /auth/restablecer-password | 422 con el mensaje legible: "...al menos un carácter especial" | Igual al esperado | ✅ Pasa | `test_mensaje_de_password_debil_se_lee_bien` |
| CP-AUT-10 | Login | Negativo | Usuario inactivo | credenciales correctas | POST /auth/login | 403 "Usuario inactivo" | Igual al esperado | ✅ Pasa | `test_auth::test_login_fallido_usuario_inactivo` |
| CP-ARC-01 | Archivos | Negativo | — | nombre ../../etc/passwd | sanitizar nombre | Se conserva solo el nombre base | Igual al esperado | ✅ Pasa | `test_file_validation::test_strips_directory_path_and_keeps_basename` |
| CP-ARC-02 | Archivos | Negativo | — | nombre con caracteres prohibidos | sanitizar nombre | Rechazado | Igual al esperado | ✅ Pasa | `test_file_validation::test_rejects_forbidden_characters` |

## 3. Frontend (Vitest)

| ID | Módulo | Tipo | Precondición | Datos de prueba | Pasos | Resultado esperado | Obtenido | Estado | Prueba |
|---|---|---|---|---|---|---|---|---|---|
| CP-FE-01 | Cliente HTTP (DEF-02) | Positivo | — | FormData con un CSV | apiClient.post | Cuerpo FormData intacto y sin Content-Type manual | Igual al esperado | ✅ Pasa | `client.test.js` |
| CP-FE-02 | Cliente HTTP | Negativo | — | Respuesta 422 de FastAPI | apiClient.post | Mensaje legible sin 'Value error,' | Igual al esperado | ✅ Pasa | `client.test.js` |
| CP-FE-03 | Cliente HTTP | Negativo | Sesión activa | Respuesta 401 | apiClient.get | Borra el token y redirige a /login | Igual al esperado | ✅ Pasa | `client.test.js` |
| CP-FE-04 | Login | Positivo | — | correo y contraseña válidos | Enviar formulario | Llama a login con los datos | Igual al esperado | ✅ Pasa | `Login.test.jsx` |
| CP-FE-05 | Login | Negativo | — | contraseña Incorrecta1 | Enviar formulario | Muestra el mensaje de error | Igual al esperado | ✅ Pasa | `Login.test.jsx` |

## Casos que detectaron defectos

| Caso | Defecto | Resultado antes de la corrección |
|---|---|---|
| CP-BIT-01 a CP-BIT-06, CP-PRO-01 | DEF-01 | 404: no existía `PATCH /bitacoras/{id}/evaluar` |
| CP-BIT-07 | DEF-01 | Respondía 200 pero no guardaba nada: escribía en un atributo que no es columna (`observacion`) |
| CP-FE-01 | DEF-02 | FormData convertido a JSON (2 de 4 pruebas fallaban con la versión de 9716189) |
| CP-AUT-08, CP-API-11 | DEF-05 | 200: aceptaba `123456` como nueva contraseña |
| CP-AUT-11 | DEF-08 | El mensaje decía "contraseÃ±a" y "carÃ¡cter" |
| CP-FE-05 | DEF-04 | El botón quedaba deshabilitado con el dato de prueba de 5 caracteres |
