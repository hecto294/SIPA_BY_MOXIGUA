# Deuda técnica — SIPA (cierre de Trimestre 6)

Prioridad según **impacto** (qué pasa si no se atiende) y **esfuerzo**. P1 = antes de cualquier despliegue real; P2 = en el siguiente trimestre; P3 = mejora.

| # | Prioridad | Deuda | Impacto | Esfuerzo | Acción propuesta | RNF / RF |
|---|---|---|---|---|---|---|
| 1 | P1 | Credenciales y `SECRET_KEY` escritas en `docker-compose.yml` | Cualquiera con acceso al repositorio puede firmar tokens válidos | Bajo | Mover a un archivo `.env` (ignorado por git) y usar `env_file:` en compose; generar una clave nueva | Seguridad |
| 2 | P1 | `DEBUG=true` y `CORS_ORIGINS="*"` en compose | Mensajes internos expuestos y cualquier sitio puede llamar a la API | Bajo | Valores por entorno: en producción `DEBUG=false` y orígenes explícitos | Seguridad |
| 3 | P1 | Ley 1581 de 2012 (protección de datos personales): no hay aviso de privacidad, autorización de tratamiento ni procedimiento para consultas y reclamos | Incumplimiento legal al manejar datos de aprendices | Medio | Aviso y casilla de autorización en el primer ingreso, registro de la aceptación, política publicada | RNF-056 |
| 4 | P1 | Sin límite de intentos en `/auth/login`: `slowapi` está configurado en `main.py` pero ningún endpoint tiene `@limiter.limit` | Ataques de fuerza bruta a contraseñas | Bajo | `@limiter.limit("5/minute")` en login y recuperación; bloqueo temporal de la cuenta | Seguridad |
| 5 | P1 | Sin copias de seguridad automáticas de PostgreSQL | Pérdida de toda la información ante un fallo del volumen | Bajo | Tarea programada con `pg_dump` y retención de 7 días; probar la restauración | Disponibilidad |
| 6 | P2 | Cobertura de pruebas del backend en 45 % (meta 70 %). Módulos sin pruebas: `reportes`, `importacion`, `instructor`, `usuarios/crud` (18 %), `empresas/crud` (27 %), `bitacoras/services` (0 %) | Cambios en esos módulos pueden romper funciones sin que nadie lo note | Alto | Subir el piso de `--cov-fail-under` 5 puntos por sprint, empezando por importación y reportes | Calidad |
| 7 | P2 | Sin integración continua (no hay workflows en `.github/workflows`) | Las pruebas y el lint dependen de que alguien los corra antes del PR | Bajo | GitHub Actions: `ruff check`, `pytest` con servicio PostgreSQL, `npm run lint`, `npm test`, `npm run build` | Calidad |
| 8 | P2 | La tabla `auditoria` y su API de consulta existen, pero ningún módulo escribe registros | No hay trazabilidad de quién cambió qué | Medio | Registrar creación, edición, inactivación y evaluación en los módulos críticos | Trazabilidad |
| 9 | P2 | Bundle principal del frontend de 1,7 MB (sin dividir) | Primera carga lenta en conexiones móviles | Medio | `React.lazy` por rol y `manualChunks` en Vite para jsPDF/html2canvas | Rendimiento |
| 10 | P2 | El login tarda ~300 ms si el correo existe y ~7 ms si no existe (medido con Newman, CP-API-05 vs CP-API-06) | Permite averiguar qué correos están registrados midiendo el tiempo | Bajo | Verificar contra un hash ficticio cuando el usuario no existe | Seguridad |
| 11 | P2 | RAPs: la migración 0006 crea `raps_pendientes` y `porcentaje_raps`, pero el modelo (`app/models.py`) no las usa | Columnas huérfanas y funcionalidad incompleta | Medio | Decidir con el equipo: implementar el seguimiento de RAPs o eliminar las columnas con una migración | Funcional |
| 12 | P3 | 49 avisos de ESLint: variables y funciones sin uso (`navigate`, `goToInicio`, `handleEliminarObservacion`…) y 6 `useEffect` sin dependencias completas | Código muerto y posibles datos desactualizados en pantalla | Bajo | Limpiar por módulo; revisar cada `useEffect` | Mantenibilidad |
| 13 | P3 | Accesibilidad: pocos atributos `aria-*`/`alt` (23 en todo el frontend), sin revisión de contraste ni navegación por teclado | Usuarios con discapacidad no pueden usar la aplicación | Medio | Auditoría con Lighthouse/axe y corrección de formularios y modales | Usabilidad |
| 14 | P3 | Imports a mitad de archivo en `usuarios/crud.py` y `usuarios/router.py` (excluidos de Ruff con `E402`) y uso de `datetime.utcnow()` (obsoleto) y `class Config` de Pydantic v1 | Avisos de deprecación; romperá con Pydantic 3 / Python 3.14 | Bajo | Mover imports arriba, `datetime.now(UTC)`, `ConfigDict` | Mantenibilidad |
| 15 | P3 | Archivos de trabajo sueltos: `aprendices_reales.csv`, `seed_datos.sql`, `crear_cartas.sql`, `esquema.txt`, `plantilla_instructores.csv` en la raíz; `body.json`, `endpoints.txt`, `tablas.txt`, `script_completo.sql`, `diagnostico_fichas.py` en `backend/` | Confusión y posible exposición de datos reales (`aprendices_reales.csv`) | Bajo | Revisar si `aprendices_reales.csv` tiene datos personales y sacarlo del historial; mover el resto a `docs/` o `scripts/legacy/` | Seguridad / orden |

## Ya resuelto en el cierre de T6

- Integración continua con GitHub Actions (`.github/workflows/ci.yml`): backend, frontend y colección Postman en cada push y PR (deuda #7).

- Scripts de arreglos puntuales (`fix_*.py`, `datos_prueba*.py`, `crear_usuario.py`, `reset_pass.py`, `run_all.py`) movidos a `scripts/legacy/`.
- ESLint y Ruff configurados y sin errores (DEF-06, DEF-07).
- Pruebas aisladas en una base separada (DEF-03).
- Script `pnpm test` para las pruebas E2E (antes devolvía error).
- README, `.env.example`, arquitectura y documentación de pruebas.
