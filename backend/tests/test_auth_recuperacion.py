"""
Pruebas del módulo crítico de autenticación: recuperación de contraseña con código,
cambio de contraseña, perfil y envío de correo.
El envío real de correo se reemplaza con mocks (no se necesita servidor SMTP).
"""
import pytest

from app.core.security import verify_password
from app.models import Usuario
from app.modules.auth import crud as auth_crud
from app.modules.auth import services as auth_services

CODIGO = "123456"


@pytest.fixture(autouse=True)
def tabla_codigos_limpia(monkeypatch):
    """Cada prueba corre en una transacción nueva: hay que volver a crear la tabla de códigos."""
    monkeypatch.setattr(auth_crud, "_table_ready", False)


@pytest.fixture()
def correo_mock(mocker):
    """Reemplaza el envío de correo y fija el código generado en 123456."""
    mocker.patch.object(auth_crud.secrets, "randbelow", return_value=int(CODIGO))
    return mocker.patch.object(auth_crud, "send_email")


# ---------------------------------------------------------------- solicitar código

def test_solicitar_codigo_envia_correo(client, seed_usuarios, correo_mock):
    r = client.post("/auth/recuperar-password", json={"email": "aprendiz@test.com"})
    assert r.status_code == 200
    assert "código" in r.json()["mensaje"]
    correo_mock.assert_called_once()
    destinatario, asunto, html, texto = correo_mock.call_args.args
    assert destinatario == "aprendiz@test.com"
    assert CODIGO in html and CODIGO in texto


def test_solicitar_codigo_correo_inexistente_misma_respuesta(client, seed_usuarios, correo_mock):
    """No revela si el correo existe: misma respuesta y no envía nada."""
    r = client.post("/auth/recuperar-password", json={"email": "nadie@test.com"})
    assert r.status_code == 200
    assert r.json()["mensaje"] == auth_crud.GENERIC_MESSAGE
    correo_mock.assert_not_called()


def test_solicitar_codigo_dos_veces_seguidas_429(client, seed_usuarios, correo_mock):
    client.post("/auth/recuperar-password", json={"email": "aprendiz@test.com"})
    r = client.post("/auth/reenviar-codigo", json={"email": "aprendiz@test.com"})
    assert r.status_code == 429


def test_fallo_de_correo_en_produccion_responde_503(client, seed_usuarios, mocker, monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "production")
    mocker.patch.object(auth_crud, "send_email", side_effect=OSError("SMTP caído"))
    r = client.post("/auth/recuperar-password", json={"email": "aprendiz@test.com"})
    assert r.status_code == 503


def test_fallo_de_correo_en_desarrollo_no_bloquea(client, seed_usuarios, mocker, monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "development")
    mocker.patch.object(auth_crud, "send_email", side_effect=OSError("SMTP caído"))
    r = client.post("/auth/recuperar-password", json={"email": "aprendiz@test.com"})
    assert r.status_code == 200


# ---------------------------------------------------------------- verificar y restablecer

def test_verificar_codigo_correcto(client, seed_usuarios, correo_mock):
    client.post("/auth/recuperar-password", json={"email": "aprendiz@test.com"})
    r = client.post("/auth/verificar-codigo", json={"email": "aprendiz@test.com", "codigo": CODIGO})
    assert r.status_code == 200


def test_verificar_codigo_incorrecto(client, seed_usuarios, correo_mock):
    client.post("/auth/recuperar-password", json={"email": "aprendiz@test.com"})
    r = client.post("/auth/verificar-codigo", json={"email": "aprendiz@test.com", "codigo": "000000"})
    assert r.status_code == 400
    assert r.json()["detail"] == "Código inválido o expirado"


def test_codigo_se_bloquea_tras_intentos_maximos(client, seed_usuarios, correo_mock):
    client.post("/auth/recuperar-password", json={"email": "aprendiz@test.com"})
    for _ in range(auth_crud.MAX_ATTEMPTS):
        client.post("/auth/verificar-codigo", json={"email": "aprendiz@test.com", "codigo": "000000"})
    # Aun con el código correcto ya no sirve
    r = client.post("/auth/verificar-codigo", json={"email": "aprendiz@test.com", "codigo": CODIGO})
    assert r.status_code == 400


def test_codigo_vencido_no_sirve(client, db_session, seed_usuarios, correo_mock):
    from sqlalchemy import text
    client.post("/auth/recuperar-password", json={"email": "aprendiz@test.com"})
    db_session.execute(text(
        "UPDATE password_reset_codes SET expires_at = now() - interval '1 minute' WHERE email = 'aprendiz@test.com'"
    ))
    db_session.commit()
    r = client.post("/auth/verificar-codigo", json={"email": "aprendiz@test.com", "codigo": CODIGO})
    assert r.status_code == 400


def test_verificar_sin_haber_pedido_codigo(client, seed_usuarios):
    r = client.post("/auth/verificar-codigo", json={"email": "aprendiz@test.com", "codigo": CODIGO})
    assert r.status_code == 400


def test_restablecer_password_y_login_con_la_nueva(client, db_session, seed_usuarios, correo_mock):
    client.post("/auth/recuperar-password", json={"email": "aprendiz@test.com"})
    r = client.post("/auth/restablecer-password", json={
        "email": "aprendiz@test.com", "codigo": CODIGO, "nueva_password": "NuevaClave#2026",
    })
    assert r.status_code == 200, r.text

    assert client.post("/auth/login", json={"email": "aprendiz@test.com", "password": "NuevaClave#2026"}).status_code == 200
    assert client.post("/auth/login", json={"email": "aprendiz@test.com", "password": "Aprendiz123!"}).status_code == 401

    # El código es de un solo uso
    r = client.post("/auth/restablecer-password", json={
        "email": "aprendiz@test.com", "codigo": CODIGO, "nueva_password": "OtraClave#2026",
    })
    assert r.status_code == 400


def test_restablecer_rechaza_password_debil(client, seed_usuarios, correo_mock):
    client.post("/auth/recuperar-password", json={"email": "aprendiz@test.com"})
    r = client.post("/auth/restablecer-password", json={
        "email": "aprendiz@test.com", "codigo": CODIGO, "nueva_password": "sinsimbolo1",
    })
    assert r.status_code == 422


def test_mensaje_de_password_debil_se_lee_bien(client, seed_usuarios, correo_mock):
    """DEF-08: los mensajes de la política de contraseñas salían con tildes dañadas."""
    client.post("/auth/recuperar-password", json={"email": "aprendiz@test.com"})
    r = client.post("/auth/restablecer-password", json={
        "email": "aprendiz@test.com", "codigo": CODIGO, "nueva_password": "Sinsimbolo1",
    })
    assert r.status_code == 422
    mensaje = r.json()["detail"][0]["msg"]
    assert "contraseña" in mensaje and "carácter especial" in mensaje
    assert "Ã" not in mensaje


# ---------------------------------------------------------------- perfil y cambio de contraseña

def test_me_devuelve_el_usuario(client, auth_headers):
    headers = auth_headers("instructor@test.com", "Instructor123!")
    r = client.get("/auth/me", headers=headers)
    assert r.status_code == 200
    assert r.json()["email"] == "instructor@test.com"


def test_me_sin_token_401(client):
    assert client.get("/auth/me").status_code == 401


def test_cambiar_password_con_actual_incorrecta(client, auth_headers):
    headers = auth_headers("instructor@test.com", "Instructor123!")
    r = client.post("/auth/cambiar-password", headers=headers,
                    json={"password_actual": "equivocada", "password_nueva": "NuevaClave#2026"})
    assert r.status_code == 400


def test_cambiar_password_correcto(client, db_session, auth_headers):
    headers = auth_headers("instructor@test.com", "Instructor123!")
    r = client.post("/auth/cambiar-password", headers=headers,
                    json={"password_actual": "Instructor123!", "password_nueva": "NuevaClave#2026"})
    assert r.status_code == 200
    db_session.expire_all()
    usuario = db_session.query(Usuario).filter(Usuario.email == "instructor@test.com").first()
    assert verify_password("NuevaClave#2026", usuario.password_hash)


def test_cambiar_password_rechaza_password_debil(client, auth_headers):
    """DEF-05: el cambio de contraseña debe exigir la misma política que el registro."""
    headers = auth_headers("instructor@test.com", "Instructor123!")
    r = client.post("/auth/cambiar-password", headers=headers,
                    json={"password_actual": "Instructor123!", "password_nueva": "123456"})
    assert r.status_code == 422


def test_subir_avatar_rechaza_archivo_que_no_es_imagen(client, auth_headers):
    headers = auth_headers("aprendiz@test.com", "Aprendiz123!")
    r = client.post("/auth/me/avatar", headers=headers,
                    files={"file": ("doc.pdf", b"%PDF-1.4", "application/pdf")})
    assert r.status_code == 400


# ---------------------------------------------------------------- servicio de correo

def test_mensaje_mime_tiene_html_y_texto():
    msg = auth_services._build_mime_message("a@test.com", "Asunto", "<p>Hola</p><br>")
    assert msg["To"] == "a@test.com"
    assert msg["Subject"] == "Asunto"
    partes = [p.get_content_type() for p in msg.get_payload()]
    assert partes == ["text/plain", "text/html"]


def test_send_email_usa_smtp_con_starttls(mocker, monkeypatch):
    monkeypatch.setattr(auth_services.settings, "SMTP_USE_SSL", False)
    monkeypatch.setattr(auth_services.settings, "SMTP_USE_TLS", True)
    monkeypatch.setattr(auth_services.settings, "SMTP_USERNAME", "usuario")
    monkeypatch.setattr(auth_services.settings, "SMTP_PASSWORD", "clave")
    smtp = mocker.patch.object(auth_services.smtplib, "SMTP")
    servidor = smtp.return_value.__enter__.return_value

    auth_services.send_email("a@test.com", "Asunto", "<p>Hola</p>")

    servidor.starttls.assert_called_once()
    servidor.login.assert_called_once_with("usuario", "clave")
    servidor.sendmail.assert_called_once()


def test_send_email_usa_ssl_directo(mocker, monkeypatch):
    monkeypatch.setattr(auth_services.settings, "SMTP_USE_SSL", True)
    monkeypatch.setattr(auth_services.settings, "SMTP_USERNAME", "")
    smtp_ssl = mocker.patch.object(auth_services.smtplib, "SMTP_SSL")
    servidor = smtp_ssl.return_value.__enter__.return_value

    auth_services.send_password_reset_code_email("a@test.com", CODIGO)

    servidor.login.assert_not_called()
    servidor.sendmail.assert_called_once()
    assert servidor.sendmail.call_args.args[1] == ["a@test.com"]


def test_send_password_reset_email_incluye_enlace(mocker):
    envio = mocker.patch.object(auth_services, "send_email")
    auth_services.send_password_reset_email("a@test.com", "https://sipa/reset?t=abc")
    assert "https://sipa/reset?t=abc" in envio.call_args.args[2]
