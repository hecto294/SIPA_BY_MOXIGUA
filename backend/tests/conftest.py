import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session
from sqlalchemy.pool import NullPool

from app.core.database import Base, get_db
from app.core.security import get_password_hash
from app.main import app
from app.models import Rol, Usuario

# ============================================================
# BASE DE DATOS DE PRUEBAS (separada de la de desarrollo)
# ============================================================
# Por defecto se usa la base "sipa_test" en el mismo servidor PostgreSQL.
# Se puede cambiar con la variable de entorno TEST_DATABASE_URL.
# La base se crea sola si no existe. Ver docs/pruebas/plan-de-pruebas.md
TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql+psycopg2://postgres:1234@localhost:5432/sipa_test"
    "?options=-c%20search_path=etapa_productiva",
)

engine = create_engine(TEST_DATABASE_URL, poolclass=NullPool)


def _crear_base_si_no_existe():
    """Crea la base de pruebas conectándose a la base 'postgres' del mismo servidor."""
    url = make_url(TEST_DATABASE_URL)
    admin = create_engine(url.set(database="postgres", query={}), isolation_level="AUTOCOMMIT")
    try:
        with admin.connect() as conn:
            existe = conn.execute(
                text("SELECT 1 FROM pg_database WHERE datname = :n"), {"n": url.database}
            ).first()
            if not existe:
                conn.execute(text(f'CREATE DATABASE "{url.database}"'))
    finally:
        admin.dispose()


@pytest.fixture(scope="session", autouse=True)
def setup_database():
    """Crea la base, el esquema y las tablas una vez por sesión de pruebas."""
    try:
        _crear_base_si_no_existe()
        with engine.begin() as conn:
            conn.execute(text("CREATE SCHEMA IF NOT EXISTS etapa_productiva"))
            conn.execute(text("""
                ALTER TABLE IF EXISTS etapa_productiva.usuarios
                  ADD COLUMN IF NOT EXISTS motivo_inactivacion VARCHAR(500),
                  ADD COLUMN IF NOT EXISTS fecha_inactivacion TIMESTAMPTZ,
                  ADD COLUMN IF NOT EXISTS motivo_eliminacion VARCHAR(500)
            """))
        Base.metadata.create_all(bind=engine)
        with engine.begin() as conn:
            conn.execute(text("""
                ALTER TABLE IF EXISTS etapa_productiva.usuarios
                  ADD COLUMN IF NOT EXISTS motivo_inactivacion VARCHAR(500),
                  ADD COLUMN IF NOT EXISTS fecha_inactivacion TIMESTAMPTZ,
                  ADD COLUMN IF NOT EXISTS motivo_eliminacion VARCHAR(500)
            """))
    except Exception as e:
        print(f"\n⚠️ No se pudo preparar la BD de pruebas ({TEST_DATABASE_URL}): {e}")
        print("Los tests que no usan BD seguirán funcionando.\n")
    yield
    engine.dispose()


@pytest.fixture()
def db_session():
    """
    Sesión aislada por prueba: todo lo que la prueba (o la API) guarde con commit()
    queda dentro de una transacción externa que se deshace al terminar.
    Así ninguna prueba deja datos que afecten a otra.
    """
    connection = engine.connect()
    transaccion = connection.begin()
    session = Session(bind=connection, join_transaction_mode="create_savepoint")
    try:
        yield session
    finally:
        session.close()
        transaccion.rollback()
        connection.close()


@pytest.fixture()
def client(db_session):
    """Cliente de pruebas con override de dependencia de BD."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def seed_roles(db_session):
    """Inserta los roles básicos si no existen."""
    roles = [
        {"id": 1, "nombre": "ADMIN", "descripcion": "Administrador"},
        {"id": 2, "nombre": "COORDINADOR", "descripcion": "Coordinador"},
        {"id": 3, "nombre": "INSTRUCTOR", "descripcion": "Instructor"},
        {"id": 4, "nombre": "APRENDIZ", "descripcion": "Aprendiz"},
        {"id": 5, "nombre": "APOYO_ADMINISTRATIVO", "descripcion": "Apoyo Administrativo"},
        {"id": 6, "nombre": "CONSULTA", "descripcion": "Consulta"},
    ]
    for r in roles:
        if not db_session.query(Rol).filter(Rol.id == r["id"]).first():
            db_session.add(Rol(**r))
    db_session.commit()


@pytest.fixture()
def seed_usuarios(db_session, seed_roles):
    """Crea usuarios de prueba para los roles principales."""
    usuarios = [
        {
            "nombre": "Admin",
            "apellido": "Test",
            "email": "admin@test.com",
            "password_hash": get_password_hash("Admin123!"),
            "rol_id": 1,
            "is_active": True,
        },
        {
            "nombre": "Instructor",
            "apellido": "Test",
            "email": "instructor@test.com",
            "password_hash": get_password_hash("Instructor123!"),
            "rol_id": 3,
            "is_active": True,
        },
        {
            "nombre": "Aprendiz",
            "apellido": "Test",
            "email": "aprendiz@test.com",
            "password_hash": get_password_hash("Aprendiz123!"),
            "rol_id": 4,
            "is_active": True,
        },
    ]
    for u in usuarios:
        if not db_session.query(Usuario).filter(Usuario.email == u["email"]).first():
            db_session.add(Usuario(**u))
    db_session.commit()


@pytest.fixture()
def auth_headers(client, seed_usuarios):
    """Retorna helpers para obtener token de cada rol."""
    def _get_token(email: str, password: str) -> dict:
        response = client.post(
            "/auth/login",
            json={"email": email, "password": password}
        )
        assert response.status_code == 200, f"Login falló: {response.text}"
        token = response.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    return _get_token