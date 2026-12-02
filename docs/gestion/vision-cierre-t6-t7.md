# Visión de cierre T6 — SIPA by Moxigua
Ficha: ADSO 3228973A  Equipo: SIPA by Moxigua  Repo: https://github.com/hecto294/SIPA_BY_MOXIGUA.git  Fecha: 2026-12-01  

Terminado en T6
- Backend completo en FastAPI (128 RF): usuarios, fichas, empresas, procesos, bitácoras,
  seguimientos, novedades, charlas, certificados, cartas, reportes, importación, notificaciones
- Auth JWT con 6 roles y recuperación de contraseña con código de un solo uso
- Validación Pydantic y política de contraseñas común
- Revisión de bitácoras por el instructor (RF-081)
- Migraciones Alembic 0001→0007 y Docker Compose
- Pruebas unitarias, integración con BD aislada, componentes y E2E Playwright (60 + 14)
- Plan de pruebas, matriz de 55 casos, Postman (29 casos), 8 defectos (issues #53–#60)
- Cobertura del módulo crítico (auth) 93 %
- Ruff y ESLint sin errores
- README con .env.example y sección de pruebas
- Arquitectura con diagramas y API en Swagger

Se lleva a T7
- 4.° backend: auditoría en Express + MongoDB
- Seguridad para producción (RNF-004, 007, 008, 011, 012, 013, 014)
- Ley 1581 (RNF-056), backups (RNF-025), correo (RNF-026), CI (RNF-042)
- Rendimiento (RNF-015, 016, 019, 020) y UX/accesibilidad (RNF-031, 034, 036, 037, 049)
- Cobertura del backend de 45 % a 70 %
- IoT no comprometido en T6

Riesgos
- Un solo backend (empezamos en T5)
- Credenciales y clave JWT en el repositorio hasta pasarlas a .env
- Evidencias en volúmenes Docker sin copia de seguridad
- Conocimiento concentrado en un integrante
