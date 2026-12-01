# Colección Postman de SIPA

| Archivo | Para qué sirve |
|---|---|
| `SIPA.postman_collection.json` | 29 peticiones en 5 carpetas (salud, autenticación, usuarios, empresas, dashboards), con casos positivos y negativos y 51 aserciones. |
| `SIPA-local.postman_environment.json` | Entorno `SIPA local`: `baseUrl` y credenciales de los usuarios de prueba. |
| `seed_postman.py` | Crea una base limpia (`sipa_postman`) con los roles y los 3 usuarios de prueba. |
| `resultado-newman.txt` | Salida de la última ejecución con Newman (29/29 peticiones, 51/51 aserciones). |

## Ejecutar desde Postman

1. Importar los dos archivos JSON (File → Import).
2. Seleccionar el entorno **SIPA local** y ajustar `baseUrl` si el backend no está en `http://localhost:8000`.
3. Abrir la colección → **Run** → ejecutar en orden. Los logins de la carpeta 02 guardan los tokens que usan las demás carpetas.

## Ejecutar desde la terminal (Newman)

> La colección crea usuarios y empresas. Úsala contra una base de pruebas, no contra la base con datos reales.

```bash
npm install -g newman

# 1. Base de pruebas limpia (desde backend/)
cd backend
export SECRET_KEY="clave-de-pruebas-de-al-menos-32-caracteres-123"
export DATABASE_URL="postgresql+psycopg2://postgres:1234@localhost:5432/sipa_postman?options=-c%20search_path=etapa_productiva"
python ../docs/pruebas/postman/seed_postman.py

# 2. Backend apuntando a esa base
uvicorn app.main:app --port 8010 &

# 3. Correr la colección
cd ../docs/pruebas/postman
newman run SIPA.postman_collection.json -e SIPA-local.postman_environment.json \
  --env-var baseUrl=http://localhost:8010
```

Con Docker se puede usar el contenedor `sipa_db` (puerto 5434, usuario `sipa_user`) cambiando usuario, contraseña y puerto en `DATABASE_URL`; el script se niega a correr sobre la base `sipa_db`.

## Casos incluidos

Los identificadores `CP-API-xx` corresponden a la matriz `docs/pruebas/matriz-casos-de-prueba.md`. Cada petición valida el código HTTP y, según el caso, el mensaje de error, el contenido de la respuesta o el tiempo de respuesta (< 2 s).
