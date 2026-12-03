# SIPA by Moxigua

[![CI - Pruebas SIPA](https://github.com/hecto294/SIPA_BY_MOXIGUA/actions/workflows/ci.yml/badge.svg)](https://github.com/hecto294/SIPA_BY_MOXIGUA/actions/workflows/ci.yml)

**Sistema de Información para el seguimiento de la Etapa Productiva** de los aprendices del SENA. Permite a coordinadores, instructores, apoyo administrativo y aprendices gestionar el proceso completo: asignación de empresa y alternativa, bitácoras, momentos de seguimiento, charlas, novedades, certificados y reportes.

| Capa | Tecnología |
|---|---|
| Frontend | React 18 + Vite 4, SweetAlert2, servido con nginx |
| Backend | FastAPI (Python 3.12), SQLAlchemy 2, Pydantic 2, JWT |
| Base de datos | PostgreSQL 16, esquema `etapa_productiva`, migraciones con Alembic |
| Pruebas | pytest (+ cobertura), Vitest + Testing Library, Playwright (E2E), Postman/Newman |

Arquitectura y diagrama: [`docs/arquitectura.md`](docs/arquitectura.md).

---

## 1. Instalación desde cero (Docker, recomendado)

Requisitos: Git, Docker y Docker Compose.

```bash
git clone https://github.com/hecto294/SIPA_BY_MOXIGUA.git
cd SIPA_BY_MOXIGUA
git checkout develop

# Construir y levantar base de datos, backend y frontend
docker compose up -d --build

# Crear / actualizar las tablas (obligatorio la primera vez y después de cada pull)
docker compose exec backend alembic upgrade head
docker compose exec backend alembic current     # debe mostrar la última migración (head)
```

| Servicio | URL |
|---|---|
| Aplicación web | http://localhost:3000 |
| API | http://localhost:8000 |
| Documentación interactiva de la API (Swagger) | http://localhost:8000/docs |
| PostgreSQL (desde el equipo) | `localhost:5434`, usuario `sipa_user`, base `sipa_db` |

Después de traer cambios (`git pull`) hay que reconstruir, porque el código va dentro de la imagen:

```bash
docker compose up -d --build
docker compose exec backend alembic upgrade head
```

Si la web muestra "Failed to fetch": revisar `docker compose ps` (los tres contenedores *Up*), `docker compose logs backend --tail 50` y que `alembic current` esté en *head*.

## 2. Instalación sin Docker (desarrollo)

Backend:

```bash
cd backend
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                    # y ajustar los valores
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
cd frontend
npm install
cp .env.example .env                                    # VITE_API_URL=http://localhost:8000
npm run dev                                             # http://localhost:5173
```

Variables de entorno: ver [`backend/.env.example`](backend/.env.example) y [`frontend/.env.example`](frontend/.env.example). `SECRET_KEY` es obligatoria (mínimo 32 caracteres).

## 3. Pruebas

### Integración continua (GitHub Actions)

Las pruebas se ejecutan **solas en GitHub** en cada push y en cada Pull Request hacia `main` o `develop` (`.github/workflows/ci.yml`). Los resultados se ven en la pestaña **Actions** del repositorio:

| Job | Qué ejecuta |
|---|---|
| Backend | Ruff, las 63 pruebas de pytest con cobertura total (mínimo 45 %) y la cobertura del módulo crítico de autenticación (mínimo 50 %) |
| Frontend | ESLint, Vitest con cobertura (umbral 70 %) y el build de producción, con Node 22 |
| API | Levanta la API con una base limpia y ejecuta la colección Postman con Newman (29 peticiones, 51 aserciones) |

Cada ejecución guarda como artefactos el reporte HTML de cobertura y el resultado de Newman. También se puede lanzar a mano desde **Actions → CI - Pruebas SIPA → Run workflow**.

### Ejecutar las pruebas en local

Plan, matriz de casos, reporte de ejecución y registro de defectos: [`docs/pruebas/`](docs/pruebas/).

**Backend** (usa una base separada, `sipa_test`, que se crea sola; nunca la de desarrollo):

```bash
cd backend
export SECRET_KEY="clave-de-pruebas-de-al-menos-32-caracteres-123"
export TEST_DATABASE_URL="postgresql+psycopg2://sipa_user:sipa_password@localhost:5434/sipa_test?options=-c%20search_path=etapa_productiva"
pytest                     # incluye el reporte de cobertura
ruff check .               # linter
```

**Frontend:**

```bash
cd frontend
npm test                   # Vitest
npm run test:coverage      # con cobertura
npm run lint               # ESLint
npm run build
```

**API con Postman/Newman:** [`docs/pruebas/postman/README.md`](docs/pruebas/postman/README.md).

**E2E (Playwright),** con la aplicación levantada en el puerto 3000:

```bash
cd e2e
pnpm install && pnpm exec playwright install
pnpm test                   # = playwright test
```

## 4. Estructura del repositorio

```
backend/          API FastAPI
  app/core/       configuración, seguridad (JWT, contraseñas), base de datos, constantes de roles
  app/modules/    un paquete por módulo funcional (router, crud, schemas, services)
  migrations/     migraciones Alembic (ver docs/ALEMBIC.md)
  tests/          pruebas pytest
frontend/         aplicación React (src/modules/<rol>/pages, src/core/api)
e2e/              pruebas Playwright
docs/             arquitectura, pruebas, deuda técnica, retrospectivas
scripts/legacy/   scripts antiguos de datos y arreglos puntuales (no se usan en ejecución)
```

## 5. Flujo de trabajo

- Ramas: `main` (entregas), `develop` (integración), ramas `feat/…`, `fix/…`, `docs/…` desde `develop` y Pull Request hacia `develop` usando la plantilla de `.github/pull_request_template.md`.
- Commits con prefijo convencional (`feat:`, `fix:`, `test:`, `docs:`, `chore:`). Las correcciones de defectos referencian el defecto o issue (`fix(auth): DEF-05 …`, `Closes #NN`).
- Deuda técnica conocida y priorizada: [`docs/deuda-tecnica.md`](docs/deuda-tecnica.md).

## Equipo

Héctor (@hecto294) · David Orjuela (@orjueladavid-dotcom) · Thiago (@tiagoma1805-alt)
