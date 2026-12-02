# Visión de cierre T6 — SIPA by Moxigua

**Ficha:** ADSO _______ **Equipo:** SIPA by Moxigua (hecto294, orjueladavid-dotcom, tiagoma1805-alt, DanielToji) **Repo:** https://github.com/hecto294/SIPA_BY_MOXIGUA.git **Fecha:** 2026-12-01 **IoT:** No

## Terminado en T6

- Backend completo en FastAPI: usuarios, fichas y programas, empresas, procesos de etapa productiva, bitácoras, seguimientos, novedades, charlas, certificados, cartas de presentación, reportes, importación masiva y notificaciones (128 RF)
- Autenticación JWT con 6 roles (admin, coordinador, instructor, aprendiz, apoyo administrativo, consulta) y recuperación de contraseña con código de un solo uso
- Validación con Pydantic en todos los esquemas y una política de contraseñas común
- Revisión de bitácoras por el instructor: aprobar o devolver con observaciones (RF-081)
- Migraciones versionadas con Alembic (0001 → 0007) y despliegue con Docker Compose
- Pruebas unitarias, de integración con la base `sipa_test` aislada, de componentes (Vitest) y E2E con Playwright: 60 de backend y 14 de frontend
- Plan de pruebas, matriz de 55 casos, colección Postman (29 casos, 51 aserciones) y 8 defectos con ciclo completo (issues #53–#60)
- Cobertura del módulo crítico (autenticación) de 93 %
- Ruff y ESLint sin errores
- README con `.env.example` y sección de pruebas
- Arquitectura documentada con diagramas y API en Swagger (`/docs`)

## Se lleva a T7

- 4.° backend: servicio de auditoría en Express + MongoDB que valide el JWT de SIPA (cubre RNF-053)
- Seguridad para producción: secretos fuera de `docker-compose.yml` (RNF-007, RNF-011), CORS restringido y `DEBUG` apagado (RNF-008, RNF-012), límite de intentos y bloqueo de cuenta (RNF-004, RNF-013), descarga de evidencias solo con sesión (RNF-014)
- Ley 1581 de protección de datos: aviso y autorización registrada (RNF-056)
- Copias de seguridad automáticas (RNF-025) y fallo de correo que no detenga la operación (RNF-026)
- Integración continua en GitHub Actions (RNF-042)
- Rendimiento: paquete del frontend dividido, paginación en el servidor y tablas virtualizadas (RNF-015, RNF-016, RNF-019, RNF-020)
- Mejoras de UX: validación en todos los formularios, mensajes claros, adaptación a celular, accesibilidad y pruebas en Firefox y Edge (RNF-031, RNF-034, RNF-036, RNF-037, RNF-049)
- Cobertura total del backend del 45 % al 70 %
- IoT no comprometido en T6

## Riesgos

- Un solo backend (el proyecto empezó en T5): el 4.° backend compite en tiempo con el despliegue
- Credenciales y clave JWT dentro del repositorio hasta que se muevan a `.env`
- Archivos de evidencias guardados en volúmenes de Docker sin copia de seguridad
- Conocimiento concentrado en un integrante
