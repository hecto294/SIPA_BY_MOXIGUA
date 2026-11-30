# Reporte de ejecución de pruebas — SIPA

| Campo | Valor |
|---|---|
| Fecha de ejecución | 30 de noviembre de 2026 |
| Versión | `develop` (0f06f7b) + rama `docs/cierre-t6` |
| Ambiente | Linux, Python 3.12, Node 20, PostgreSQL 16; base de pruebas `sipa_test` y `sipa_postman` (separadas de `sipa_db`) |
| Ejecutado por | Equipo SIPA ✏️ (nombre de quien re-ejecute antes de entregar) |
| Plan | [plan-de-pruebas.md](plan-de-pruebas.md) · Casos: [matriz-casos-de-prueba.md](matriz-casos-de-prueba.md) |

## 1. Resumen

| Suite | Ejecutadas | Pasan | Fallan | Resultado |
|---|---|---|---|---|
| Backend — pytest (unitarias + integración) | 60 | 60 | 0 | ✅ |
| Frontend — Vitest | 14 | 14 | 0 | ✅ |
| API — Newman (colección Postman) | 29 peticiones / 51 aserciones | 29 / 51 | 0 | ✅ |
| Análisis estático — Ruff (backend) | — | Sin hallazgos | 0 | ✅ |
| Análisis estático — ESLint (frontend) | — | 0 errores, 49 avisos | 0 | ✅ (avisos en deuda técnica) |
| Build de producción del frontend | 1 | 1 | 0 | ✅ |
| E2E — Playwright | No ejecutado en esta corrida | — | — | ⏳ Requiere la aplicación levantada en Docker (ver README) |

**Casos de la matriz:** 55 ejecutados, 55 pasan (29 de API, 21 de backend y 5 de frontend; positivos: 20, negativos: 35).

## 2. Cobertura

### Backend (pytest-cov)

| Alcance | Antes del cierre | Ahora |
|---|---|---|
| Total del backend | 42 % | **45,2 %** (piso configurado: 45 %; meta: 70 %) |
| `auth/crud.py` | 33 % | 98 % |
| `auth/services.py` | 23 % | 97 % |
| `auth/router.py` | 62 % | 78 % |
| `auth/schemas.py` | — | 100 % |
| **Módulo de autenticación (4 archivos)** | — | **93 %** |
| `core/security.py` | 87 % | 87 % |
| `bitacoras/router.py` | — | 47 % |

Módulos con menor cobertura (prioridad para T7): `usuarios/crud.py` 18 %, `usuarios/router.py` 25 %, `empresas/crud.py` 27 %, `bitacoras/services.py` 0 %, `reportes`, `importacion`, `instructor`.

### Frontend (Vitest + v8)

Antes la cobertura solo medía `Input.jsx` y por eso mostraba 100 %. Ahora mide los tres archivos que tienen pruebas:

| Archivo | Líneas | Ramas | Funciones |
|---|---|---|---|
| `core/api/client.js` | 98 % | 76 % | 100 % |
| `modules/auth/pages/Login.jsx` | 98 % | 73 % | 90 % |
| `modules/shared/ui/Input.jsx` | 100 % | 100 % | 100 % |
| **Total medido** | **98,4 %** | **75,3 %** (umbral 70 %) | **95,5 %** |

## 3. Rendimiento observado (Newman)

Tiempo promedio de respuesta 64 ms, máximo 363 ms; todas las peticiones con aserción de tiempo respondieron en menos de 2 s. Los logins tardan ~300 ms por el cálculo de bcrypt (esperado).

**Hallazgo:** el login con un correo inexistente responde en ~7 ms y con uno existente en ~300 ms; la diferencia permite averiguar qué correos están registrados. Registrado en la deuda técnica (#10).

## 4. Defectos

8 defectos registrados durante la ejecución, 8 corregidos y re-ejecutados (detalle en [registro-defectos.md](registro-defectos.md)):

| ID | Severidad | Prueba que lo detectó | Antes | Después |
|---|---|---|---|---|
| DEF-01 | Alta | `test_proceso_flow`, `test_bitacoras_evaluacion` | 8 fallan (404) | 8 pasan |
| DEF-02 | Crítica | `client.test.js` | 2 de 4 fallan | 4 de 4 pasan |
| DEF-03 | Media | Suite completa de pytest | Fallos según el orden | 60/60 estables |
| DEF-04 | Baja | `Login.test.jsx` | 1 falla | 3/3 pasan |
| DEF-05 | Alta | `test_cambiar_password_rechaza_password_debil` | 200 (acepta `123456`) | 422 |
| DEF-06 | Baja | `npm run lint` | No cargaba | 0 errores |
| DEF-07 | Baja | Ruff F811 | Ruta duplicada | Eliminada |
| DEF-08 | Media | `test_mensaje_de_password_debil_se_lee_bien` | "contraseÃ±a" | "contraseña" |

## 5. Conclusión

Se cumplen los criterios de salida del plan, excepto la meta de cobertura global del 70 %, que queda como deuda priorizada para T7 con un piso de 45 % que impide retroceder. No hay defectos abiertos de severidad crítica o alta.

## 6. Evidencias

- Salida completa de Newman: [`postman/resultado-newman.txt`](postman/resultado-newman.txt)
- Para regenerar este reporte: comandos de la sección *Pruebas* del [README](../../README.md).
