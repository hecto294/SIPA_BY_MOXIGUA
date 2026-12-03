"""
Regresión DEF-09: los dashboards respondían 500 ('str' object has no attribute 'value')
cuando algún proceso tenía documentos del checklist. El navegador lo mostraba como
error de CORS / "Failed to fetch" en todos los roles.
"""
import pytest

from app.models import Bitacora, ChecklistDocumentoProceso
from tests.test_bitacoras_evaluacion import bitacora_enviada  # noqa: F401  (fixture)


@pytest.fixture()
def proceso_con_checklist(db_session, bitacora_enviada):  # noqa: F811
    proceso_id = db_session.get(Bitacora, bitacora_enviada["enviada"]).proceso_id
    db_session.add_all([
        ChecklistDocumentoProceso(proceso_id=proceso_id, tipo_documento="CONTRATO", estado="PENDIENTE"),
        ChecklistDocumentoProceso(proceso_id=proceso_id, tipo_documento="ARL", estado="ENTREGADO"),
    ])
    db_session.commit()
    return proceso_id


@pytest.mark.parametrize("email,password,ruta", [
    ("admin@test.com", "Admin123!", "/dashboards/admin"),
    ("instructor@test.com", "Instructor123!", "/dashboards/instructor"),
])
def test_dashboard_con_documentos_en_checklist(client, auth_headers, proceso_con_checklist, email, password, ruta):
    r = client.get(ruta, headers=auth_headers(email, password))
    assert r.status_code == 200, r.text
