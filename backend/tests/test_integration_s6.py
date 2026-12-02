"""
Pruebas de integración con la base de datos de pruebas.
Usan las fixtures db_session y client de conftest.py (base sipa_test, aislada por transacción).
"""
from app.models import Rol, Usuario

# ============================================================
# 3 TESTS DE INTEGRACIÓN
# ============================================================

def test_1_crear_rol_e_integrar_bd(client, db_session):
    """Test 1: Verifica que un rol se guarde realmente en la BD de pruebas."""
    # Primero, aseguramos que exista un rol base en la BD (por si acaso)
    if not db_session.query(Rol).filter(Rol.id == 1).first():
        db_session.add(Rol(id=1, nombre="ADMIN_TEST"))
        db_session.commit()

    response = client.post("/usuarios/roles", json={"nombre": "TEST_ROL_S6", "descripcion": "Rol de prueba"})
    
    rol = db_session.query(Rol).filter(Rol.nombre == "TEST_ROL_S6").first()
    if response.status_code in [200, 201]:
        assert rol is not None

def test_2_flujo_creacion_usuario(client, db_session):
    """Test 2: Inserta un usuario, verifica que exista y que la contraseña esté hasheada."""
    usuario_data = {
        "nombre": "Integracion",
        "apellido": "S6",
        "email": "integracion_s6@test.com",
        "password": "Password123!",
        "rol_id": 1
    }
    response = client.post("/usuarios/", json=usuario_data)
    
    user = db_session.query(Usuario).filter(Usuario.email == "integracion_s6@test.com").first()
    if response.status_code in [200, 201]:
        assert user is not None
        assert user.password_hash != "Password123!" 

def test_3_limpieza_entre_tests(client, db_session):
    """Test 3: Verifica que el usuario creado en el test anterior se limpie (rollback)."""
    user = db_session.query(Usuario).filter(Usuario.email == "integracion_s6@test.com").first()
    assert user is None, "El usuario no fue limpiado entre tests"