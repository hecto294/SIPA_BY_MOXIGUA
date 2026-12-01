# Visión de cierre T6 y plan T7 — SIPA

> **BORRADOR para validar con todo el equipo.** Las secciones marcadas con ✏️ deben completarlas o confirmarlas los integrantes; no entregar sin esa revisión.

## 1. Visión del producto

SIPA reemplaza el seguimiento manual (hojas de cálculo, correos y formatos en papel) de la etapa productiva de los aprendices del SENA por una sola aplicación web donde coordinadores, instructores, apoyo administrativo y aprendices registran y consultan el avance de cada proceso: alternativa y empresa, bitácoras, momentos de seguimiento, novedades, charlas, documentos y certificación.

**Para quién:** coordinación académica, instructores de seguimiento, apoyo administrativo y aprendices en etapa productiva.

**Valor:** saber en cualquier momento en qué estado está cada aprendiz, qué está pendiente y quién debe actuar, con evidencias guardadas y reportes listos.

## 2. Estado al cierre de T6

| Aspecto | Estado |
|---|---|
| Requerimientos funcionales | 128 RF evaluados con cumplimiento; RF-081 (revisión de bitácoras por el instructor) completado en el cierre |
| Requerimientos no funcionales | 55 de 56 cumplidos; pendiente RNF-056 (Ley 1581 de protección de datos) |
| Pruebas | Backend 60 pruebas (cobertura 45 %, autenticación ≥ 78 %); frontend 14 pruebas; API 29 casos en Postman; E2E con Playwright |
| Calidad estática | Ruff sin errores; ESLint 0 errores |
| Defectos | 8 registrados en el cierre, 8 cerrados con prueba de regresión |
| Documentación | README, arquitectura, plan y matriz de pruebas, registro de defectos, deuda técnica |

✏️ Logros del trimestre que el equipo quiera destacar:

- …
- …

## 3. Qué no se alcanzó en T6 y por qué

✏️ Completar con el equipo. Puntos detectados en la revisión:

- Cobertura global por debajo de la meta del 70 %.
- Sin integración continua (GitHub Actions).
- Cumplimiento de la Ley 1581 (aviso de privacidad y autorización de datos).
- Trazabilidad: la tabla de auditoría no se llena.

## 4. Objetivos para T7

Propuesta priorizada a partir de la [deuda técnica](../deuda-tecnica.md):

| # | Objetivo | Indicador de éxito | Responsable ✏️ |
|---|---|---|---|
| 1 | Preparar el despliegue seguro (secretos fuera del repositorio, `DEBUG=false`, CORS cerrado, límite de intentos en login) | Deuda P1 #1, #2 y #4 cerradas | |
| 2 | Cumplir la Ley 1581 | Aviso y autorización registrados en el primer ingreso | |
| 3 | Integración continua | Workflow que corre lint, pruebas y build en cada PR | |
| 4 | Subir la cobertura del backend | 60 % a mitad de T7, 70 % al cierre | |
| 5 | Copias de seguridad y restauración probada | Restauración documentada y ejecutada una vez | |
| 6 | Auditoría de acciones críticas | Registros de creación, edición, inactivación y evaluación | |

## 5. Riesgos para T7

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| Concentración del conocimiento: la mayoría de los commits los hace un solo integrante | Alta | Alto | Rotación de capas (ver `docs/matriz-rotacion.md`) y revisión cruzada de PR |
| Cambios sin pruebas rompen funciones existentes (como pasó con DEF-02) | Media | Alto | CI obligatoria y prueba de regresión por cada defecto |
| ✏️ … | | | |

## 6. Validación

| Integrante | Rol en el equipo ✏️ | Revisó y está de acuerdo (fecha) |
|---|---|---|
| hecto294 | | |
| orjueladavid-dotcom | | |
| tiagoma1805-alt | | |
| DanielToji | | |
