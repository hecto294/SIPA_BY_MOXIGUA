"""Prepara una base de datos limpia para ejecutar la colección Postman/Newman.

Uso (desde la carpeta backend/):
    DATABASE_URL="postgresql+psycopg2://postgres:1234@localhost:5432/sipa_postman?options=-c%20search_path=etapa_productiva" \
    SECRET_KEY=... python ../docs/pruebas/postman/seed_postman.py

Crea la base si no existe, el esquema, las tablas, los 6 roles y 3 usuarios:
    admin@test.com / Admin123!   instructor@test.com / Instructor123!   aprendiz@test.com / Aprendiz123!
NUNCA apuntar a la base de desarrollo ni a la de producción: borra y recrea las tablas.
"""
import os
import sys

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

sys.path.insert(0, os.getcwd())
from app.core.database import Base  # noqa: E402
from app.core.security import get_password_hash  # noqa: E402
from app.models import Rol, Usuario  # noqa: E402

URL = os.environ["DATABASE_URL"]
url = make_url(URL)
if url.database in ("sipa_db", "sipa"):
    sys.exit("Por seguridad este script no corre sobre la base de desarrollo.")

admin = create_engine(url.set(database="postgres", query={}), isolation_level="AUTOCOMMIT")
with admin.connect() as c:
    if not c.execute(text("SELECT 1 FROM pg_database WHERE datname=:n"), {"n": url.database}).first():
        c.execute(text(f'CREATE DATABASE "{url.database}"'))
admin.dispose()

engine = create_engine(URL)
with engine.begin() as c:
    c.execute(text("DROP SCHEMA IF EXISTS etapa_productiva CASCADE"))
    c.execute(text("CREATE SCHEMA etapa_productiva"))
Base.metadata.create_all(bind=engine)

with Session(engine) as db:
    for i, n in enumerate(["ADMIN", "COORDINADOR", "INSTRUCTOR", "APRENDIZ", "APOYO_ADMINISTRATIVO", "CONSULTA"], 1):
        db.add(Rol(id=i, nombre=n, descripcion=n.title()))
    db.flush()
    for nombre, email, pwd, rol in [
        ("Admin", "admin@test.com", "Admin123!", 1),
        ("Instructor", "instructor@test.com", "Instructor123!", 3),
        ("Aprendiz", "aprendiz@test.com", "Aprendiz123!", 4),
    ]:
        db.add(Usuario(nombre=nombre, apellido="Postman", email=email,
                       password_hash=get_password_hash(pwd), rol_id=rol, is_active=True))
    db.commit()
print("Base", url.database, "lista para Newman.")
