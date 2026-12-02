# Retrospectivas de sprint — SIPA (T6)

**Equipo:** Héctor (hecto294), David Orjuela (orjueladavid-dotcom), Thiago (tiagoma1805-alt)

Formato: *¿Qué salió bien? · ¿Qué salió mal? · ¿Qué vamos a cambiar?* Cada acción tiene responsable y se revisa en la siguiente retrospectiva. Las dos retrospectivas se enfocan en el **proceso de pruebas**, que fue el tema del trimestre.

---

## Sprint 1 — Pruebas por semanas S1 a S6 (17 de octubre – 3 de noviembre de 2026)

**Objetivo del sprint:** construir la base de pruebas del proyecto, una capa por semana: E2E (S1), unitarias (S2), componentes (S3), seguridad de la API (S4), dobles de prueba (S5) e integración con la base de datos (S6), sin frenar las funcionalidades pendientes.

**¿Se cumplió?** Parcial. Se entregaron las seis semanas (PR #27 a #35), pero las pruebas no se volvieron parte del trabajo diario y algunas quedaron inestables.

### Reparto del sprint

| Integrante | Qué hizo |
|---|---|
| Héctor | Configuración de Playwright y primer E2E (S1), pruebas unitarias y cobertura (S2), pruebas de componente de `Input` (S3), pruebas de seguridad y contrato de la API (S4), dobles de prueba (S5) e integración con la base en Docker (S6) |
| David | E2E de navegación Landing → Login con patrón AAA, pruebas de componente de `Login` con user-event y pruebas de validación; módulo de cartas de presentación (subida de PDF, búsqueda) |
| Thiago | Cambio de títulos en la vista de fichas (`VerFichas`) y apoyo en funcionalidades pendientes |

### ¿Qué salió bien?

- Cada semana dejó pruebas que funcionan: el primer E2E de Playwright, las pruebas de componente de `Input` y `Login`, las de seguridad y contrato de la API y las de stub, mock y spy.
- Las pruebas de mutantes (S3, S4 y S5) nos sirvieron para comprobar que las pruebas detectan un cambio en el código, y no solo que pasan.
- En S4 la cobertura de `core/security.py` llegó al 87 %.
- Cada semana se entregó por PR con la plantilla de `.github/pull_request_template.md`.
- David y Héctor trabajaron en paralelo en las pruebas de frontend y backend sin pisarse, porque cada uno tenía su capa.

### ¿Qué salió mal?

- **La integración continua nunca corrió.** El workflow de S2 quedó en `backend/.github/workflows/tests.yml` y GitHub solo lee `.github/workflows/` en la raíz. Nadie lo notó porque nadie revisó la pestaña Actions.
- **Las pruebas compartían datos.** La de integración (S6) usaba su propia base en el puerto 5433 y las demás la base de desarrollo; una prueba dejaba al admin inactivo y la siguiente fallaba, según el orden (DEF-03).
- Los umbrales de cobertura se subieron (40 % → 70 %) más rápido que las pruebas, así que `pytest` terminaba en rojo y dejamos de mirarlo.
- La mayoría de las pruebas del backend quedaron en manos de Héctor; Thiago casi no participó en las pruebas porque estaba con funcionalidades pendientes.
- Las pruebas fueron un entregable semanal aparte y no se corrían al cambiar funcionalidades.

### Acciones de mejora

| Acción | Responsable | Fecha límite |
|---|---|---|
| Correr `pytest` y `npm test` antes de abrir cualquier PR y dejar el resultado en la descripción | Todo el equipo | Desde el sprint 2 |
| Una sola base de pruebas, separada de la de desarrollo, con datos que se limpien en cada prueba | Héctor | Sprint 2 |
| Que Thiago escriba pruebas de los módulos que construye (novedades, procesos) | Thiago | Sprint 2 |
| Revisar que el workflow de integración continua se ejecute en GitHub | David | Sprint 2 |

---

## Sprint 2 — Alembic, requerimientos y cierre (13 de noviembre – 1 de diciembre de 2026)

**Objetivo del sprint:** pasar las migraciones a Alembic, completar los requerimientos funcionales de todos los roles y cerrar el trimestre con pruebas, defectos y documentación.

**¿Se cumplió?** Sí en lo funcional (128 RF) y en las pruebas del cierre; parcial en las acciones del sprint 1.

### Reparto del sprint

| Integrante | Qué hizo |
|---|---|
| Héctor | Migraciones Alembic 0005 y 0006 y documentación del procedimiento; pruebas críticas de Playwright (login por roles y carga de instructores); módulos de coordinador, instructor y admin; observaciones de bitácoras y reportes finales en PDF; unificación del layout; integración del cierre (RF-081, pruebas, linters y documentación) |
| David | Tareas pendientes de la revisión de requerimientos (PR #49–#51); revisión y fusión del PR de cierre; registro de los 8 defectos como issues (#53–#60) y su enlace con la documentación (PR #61) |
| Thiago | Tareas faltantes de novedades, centros de formación y fichas; módulo instructor, novedades, creación de procesos y migración 0007 (PR #50); inicio de la Ley 1581 (política de datos) en la rama `TAREAS_HECHAS` |

### ¿Qué salió bien?

- Alembic reemplazó la creación automática de tablas (migraciones 0001 a 0007), y cada cambio de base quedó versionado.
- Las pruebas encontraron defectos reales que no habíamos visto usando la aplicación:
  - **DEF-01 (#53):** el instructor no podía aprobar ni devolver bitácoras (RF-081). Lo detectó la prueba del flujo completo con un 404.
  - **DEF-05 (#57):** cambiar la contraseña aceptaba `123456`.
  - **DEF-08 (#60):** los mensajes de contraseña salían con tildes dañadas.
- Cada defecto se corrigió con el mismo ciclo: la prueba falla, se corrige y la prueba pasa. Los 8 quedaron como issues (#53–#60).
- Las pruebas quedaron aisladas: base `sipa_test` y cada prueba en una transacción que se revierte. La suite pasa 60/60 sin importar el orden.
- Agregamos pruebas de API con Postman y Newman (29 casos), que verifican permisos y mensajes de error desde fuera del código.
- David revisó y fusionó el PR de cierre, así que no lo aprobó la misma persona que lo hizo.

### ¿Qué salió mal?

- **DEF-02 (#54):** un cambio grande en el cliente HTTP (commit 9716189, PR #50) rompió todas las subidas de archivos y llegó a `develop`. Ninguna prueba cubría el envío de `FormData`, y no se corrieron las pruebas antes de fusionar.
- Hubo varias fusiones con conflictos (PR #49 a #51) por ramas que se quedaron atrás de `develop`; algunos arreglos se perdieron y hubo que rehacerlos.
- La rama `TAREAS_HECHAS` se creó desde una versión vieja; al compararla con `develop` deshacía correcciones (3 pruebas del backend y 1 del frontend fallan), así que no se pudo fusionar en el cierre.
- Las acciones del sprint 1 se cumplieron tarde: la base de pruebas aislada y la revisión del workflow llegaron en el cierre y no al inicio del sprint.
- ESLint no cargaba desde antes (DEF-06) y nadie lo había notado, porque no se corría.
- El equipo pasó de 4 a 3 integrantes y hubo que repartir de nuevo las tareas.

### Seguimiento de las acciones del sprint 1

| Acción anterior | Resultado |
|---|---|
| Correr las pruebas antes de cada PR | No se cumplió a tiempo: DEF-02 llegó a `develop` por eso |
| Base de pruebas única y separada (Héctor) | Cumplida en el cierre (DEF-03, #55) |
| Thiago escribe pruebas de sus módulos | No se cumplió: novedades y procesos siguen con poca cobertura |
| Revisar el workflow de integración continua (David) | Se descubrió que nunca había corrido; queda para T7 (RNF-042) |

### Acciones de mejora (para T7)

| Acción | Responsable | Fecha límite |
|---|---|---|
| Mover el workflow a `.github/workflows/` y exigir que pase para fusionar | David | Primera semana de T7 |
| Actualizar la rama con `develop` y correr las pruebas antes de abrir un PR | Todo el equipo | Desde el inicio de T7 |
| Rehacer el RNF-056 de `TAREAS_HECHAS` en una rama nueva desde `develop`, como migración Alembic y con pruebas | Thiago | Segunda semana de T7 |
| Toda corrección de defecto lleva un issue y una prueba de regresión (`fix: … Closes #NN`) | Todo el equipo | Desde el inicio de T7 |
| Cada PR lo revisa un integrante distinto de quien lo hizo | Todo el equipo | Desde el inicio de T7 |
| Subir la cobertura del backend 5 puntos por sprint, empezando por usuarios e importación | David y Héctor | Cada sprint de T7 |

### Métricas del sprint

| Métrica | Valor |
|---|---|
| Requerimientos funcionales completos | 128 |
| PR fusionados | #45 a #61 |
| Defectos encontrados / cerrados | 8 / 8 |
| Pruebas backend / frontend / API | 60 / 14 / 29 casos |
| Cobertura backend total / autenticación | 45 % / 93 % |
