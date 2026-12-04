"""Configuración de pytest para los tests del backend SIPA.

El esquema lo maneja Alembic. El conftest solo se conecta a la base de
datos de desarrollo (sipa_db) y usa transacciones aisladas por test.
"""
import os

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import NullPool

TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql+psycopg2://sipa_user:sipa_password@localhost:5434/sipa_db",
)

engine = create_engine(TEST_DATABASE_URL, poolclass=NullPool)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="session", autouse=True)
def setup_database():
    """Solo verifica conexión. El esquema ya está migrado por Alembic."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as e:
        print(f"\n⚠️ Error conectando a BD: {e}")
    yield
    engine.dispose()


@pytest.fixture()
def db_session():
    """Transacción aislada por test: rollback al terminar."""
    connection = engine.connect()
    transaccion = connection.begin()
    session = TestingSessionLocal(bind=connection)
    try:
        yield session
    finally:
        session.close()
        transaccion.rollback()
        connection.close()


@pytest.fixture()
def client(db_session):
    """Cliente FastAPI con la sesión de BD de la prueba."""
    from fastapi.testclient import TestClient
    from app.main import app
    from app.core.database import get_db

    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
