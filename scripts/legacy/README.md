# Scripts heredados

Scripts que estaban sueltos en la raíz del repositorio. **La aplicación no los usa**: se conservan como referencia histórica y para cargar datos de demostración en una base local.

| Script | Qué hacía | ¿Se puede volver a usar? |
|---|---|---|
| `fix_botones.py`, `fix_botones_exacto.py`, `fix_rf101.py` | Reemplazos de texto puntuales en `CartasPresentacion.jsx` | No: los cambios ya están en el código |
| `fix_descarga_masiva.py` | Reemplazo puntual en `VerCertificados.jsx` | No: el cambio ya está en el código |
| `crear_usuario.py`, `reset_pass.py` | Crear un usuario o reiniciar una contraseña directamente en la base | Solo en desarrollo |
| `datos_prueba.py`, `datos_prueba2.py`, `datos_prueba3.py`, `run_all.py` | Cargar datos de demostración (fichas, procesos, usuarios) | Solo en desarrollo |

Si se ejecuta alguno, hacerlo **desde la raíz del repositorio** (`python scripts/legacy/<script>.py`), porque usan rutas relativas, y revisar antes la cadena de conexión que tienen escrita. No ejecutarlos contra una base con datos reales.

Para crear datos de prueba de forma controlada se recomienda usar las fixtures de `backend/tests/conftest.py` o `docs/pruebas/postman/seed_postman.py`.
