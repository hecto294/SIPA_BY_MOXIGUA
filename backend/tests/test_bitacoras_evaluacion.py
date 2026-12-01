"""
Pruebas de regresión del defecto DEF-01 (RF-081): el instructor no podía aprobar ni
devolver una bitácora, y la observación no se guardaba.
Ver docs/pruebas/registro-defectos.md.
"""
from datetime import date, datetime, timedelta, timezone

import pytest

from app.core.security import get_password_hash
from app.models import Bitacora, Ficha, ModalidadEP, ProcesoEtapaProductiva, ProgramaFormacion, Usuario


@pytest.fixture()
def bitacora_enviada(db_session, seed_usuarios):
    """Proceso del instructor de prueba con una bitácora ENVIADA y otra en BORRADOR."""
    programa = ProgramaFormacion(codigo="EVAL01", nombre="Programa evaluación", is_active=True)
    modalidad = ModalidadEP(nombre="Pasantía evaluación", is_active=True)
    db_session.add_all([programa, modalidad])
    db_session.flush()
    ficha = Ficha(
        programa_id=programa.id, numero_ficha="EVAL-001",
        fecha_inicio=date.today(), fecha_fin=date.today() + timedelta(days=365), is_active=True,
    )
    db_session.add(ficha)
    db_session.flush()

    aprendiz = db_session.query(Usuario).filter(Usuario.email == "aprendiz@test.com").first()
    instructor = db_session.query(Usuario).filter(Usuario.email == "instructor@test.com").first()
    proceso = ProcesoEtapaProductiva(
        aprendiz_id=aprendiz.id, ficha_id=ficha.id, modalidad_id=modalidad.id,
        instructor_id=instructor.id, fecha_inicio=date.today(),
        fecha_fin=date.today() + timedelta(days=180), estado="ACTIVO", is_active=True,
    )
    db_session.add(proceso)
    db_session.flush()

    enviada = Bitacora(
        proceso_id=proceso.id, numero_bitacora=1, periodo_reportado=date.today().strftime("%Y-%m"),
        titulo="Semana 1", contenido="Actividades de la semana", estado="ENVIADA",
        fecha_envio=datetime.now(timezone.utc), is_active=True,
    )
    borrador = Bitacora(
        proceso_id=proceso.id, numero_bitacora=2, periodo_reportado=date.today().strftime("%Y-%m"),
        titulo="Semana 2", contenido="Borrador sin enviar", estado="BORRADOR", is_active=True,
    )
    db_session.add_all([enviada, borrador])
    db_session.commit()
    return {"enviada": enviada.id, "borrador": borrador.id}


def test_instructor_aprueba_bitacora(client, auth_headers, bitacora_enviada):
    headers = auth_headers("instructor@test.com", "Instructor123!")
    r = client.patch(f"/bitacoras/{bitacora_enviada['enviada']}/evaluar", headers=headers,
                     json={"estado": "APROBADA", "retroalimentacion": "Buen trabajo"})
    assert r.status_code == 200, r.text
    assert r.json()["estado"] == "APROBADA"
    assert r.json()["instructor_retroalimentacion"] == "Buen trabajo"
    assert r.json()["fecha_revision"] is not None


def test_devolver_con_observaciones_exige_texto(client, auth_headers, bitacora_enviada):
    headers = auth_headers("instructor@test.com", "Instructor123!")
    url = f"/bitacoras/{bitacora_enviada['enviada']}/evaluar"
    r = client.patch(url, headers=headers, json={"estado": "CON_OBSERVACIONES"})
    assert r.status_code == 422

    r = client.patch(url, headers=headers,
                     json={"estado": "CON_OBSERVACIONES", "retroalimentacion": "Falta la evidencia del jueves"})
    assert r.status_code == 200, r.text
    assert r.json()["estado"] == "CON_OBSERVACIONES"


def test_no_se_evalua_un_borrador(client, auth_headers, bitacora_enviada):
    headers = auth_headers("instructor@test.com", "Instructor123!")
    r = client.patch(f"/bitacoras/{bitacora_enviada['borrador']}/evaluar", headers=headers,
                     json={"estado": "APROBADA"})
    assert r.status_code == 400


def test_estado_invalido_rechazado(client, auth_headers, bitacora_enviada):
    headers = auth_headers("instructor@test.com", "Instructor123!")
    r = client.patch(f"/bitacoras/{bitacora_enviada['enviada']}/evaluar", headers=headers,
                     json={"estado": "BORRADOR"})
    assert r.status_code == 422


def test_instructor_ajeno_no_puede_evaluar(client, auth_headers, db_session, bitacora_enviada):
    db_session.add(Usuario(
        nombre="Otro", apellido="Instructor", email="otro.instructor@test.com",
        password_hash=get_password_hash("Otro123!"), rol_id=3, is_active=True,
    ))
    db_session.commit()
    headers = auth_headers("otro.instructor@test.com", "Otro123!")
    r = client.patch(f"/bitacoras/{bitacora_enviada['enviada']}/evaluar", headers=headers,
                     json={"estado": "APROBADA"})
    assert r.status_code == 403


def test_aprendiz_no_puede_evaluar(client, auth_headers, bitacora_enviada):
    headers = auth_headers("aprendiz@test.com", "Aprendiz123!")
    r = client.patch(f"/bitacoras/{bitacora_enviada['enviada']}/evaluar", headers=headers,
                     json={"estado": "APROBADA"})
    assert r.status_code == 403


def test_observacion_se_guarda(client, auth_headers, db_session, bitacora_enviada):
    headers = auth_headers("instructor@test.com", "Instructor123!")
    r = client.patch(f"/bitacoras/{bitacora_enviada['enviada']}/observacion", headers=headers,
                     params={"observacion": "Revisar ortografía"})
    assert r.status_code == 200, r.text
    db_session.expire_all()
    bitacora = db_session.get(Bitacora, bitacora_enviada["enviada"])
    assert bitacora.instructor_retroalimentacion == "Revisar ortografía"
    assert bitacora.estado == "ENVIADA"
