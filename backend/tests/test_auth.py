def test_login_exitoso(client, auth_headers):
    """Verifica que un usuario válido puede autenticarse."""
    headers = auth_headers("admin@test.com", "Admin123!")
    response = client.get("/auth/me", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "admin@test.com"
    assert data["rol_id"] == 1


def test_login_fallido_contraseña(client, seed_usuarios):
    """Credenciales inválidas retornan 401."""
    response = client.post(
        "/auth/login",
        json={"email": "admin@test.com", "password": "incorrecta"}
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Credenciales incorrectas"


def test_login_fallido_usuario_inactivo(client, db_session, seed_usuarios):
    """Un usuario inactivo no puede autenticarse (403 «Usuario inactivo»)."""
    from app.models import Usuario
    user = db_session.query(Usuario).filter(Usuario.email == "admin@test.com").first()
    user.is_active = False
    db_session.commit()

    response = client.post(
        "/auth/login",
        json={"email": "admin@test.com", "password": "Admin123!"}
    )
    assert response.status_code == 403
    assert response.json()["detail"] == "Usuario inactivo"

def test_token_formulario_para_swagger(client, seed_usuarios):
    """El botón Authorize de /docs envía un formulario a /auth/token."""
    r = client.post("/auth/token", data={"username": "admin@test.com", "password": "Admin123!"})
    assert r.status_code == 200
    token = r.json()["access_token"]
    assert client.get("/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 200
    malo = client.post("/auth/token", data={"username": "admin@test.com", "password": "Mala123!"})
    assert malo.status_code == 401
