# Implementación RF-081 y RNF-056

## RF-081 – Revisión de bitácoras
- El instructor asignado puede guardar retroalimentación, devolver la bitácora con estado `CON_OBSERVACIONES` o aprobarla con estado `APROBADA`.
- La API guarda `instructor_retroalimentacion` y `fecha_revision` en `etapa_productiva.bitacoras`.
- La pantalla del instructor muestra estado y fecha de revisión y actualiza la tarjeta después de guardar.
- La ruta `PATCH /bitacoras/{id}/observacion` exige rol instructor y valida que sea el instructor asignado al proceso.

## RNF-056 – Tratamiento de datos personales
- Se agregó una página pública en `/politica-datos`, enlazada desde el inicio de sesión y Gestión de Usuarios.
- Al crear un usuario con rol Aprendiz (rol_id 4), se exige confirmar que el titular ya otorgó autorización previa e informada.
- La carga masiva de aprendices exige la columna `consentimiento_datos` con valor `SI`; la plantilla de carga masiva de usuarios también incluye esa columna.
- SIPA registra el indicador de autorización, fecha y versión de política en el usuario.

## Paso obligatorio antes de ejecutar
Aplicar la migración a la base de datos existente:

```bash
docker exec -i sipa_db psql -U sipa_user -d sipa_db < backend/migrations/20261201_rnf056_consentimiento_datos.sql
```

Si el contenedor o las credenciales tienen otros nombres, ajustar `sipa_db`, `sipa_user` y `sipa_db`. Si se usa una base distinta, ejecutar el SQL allí.

La política publicada es una base funcional para la aplicación y debe ser revisada por el responsable institucional del SENA, completando canales oficiales de contacto y reclamos antes de producción.
