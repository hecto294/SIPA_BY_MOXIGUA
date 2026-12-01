"""motivos de inactivación/eliminación de usuarios y enlace_url de evidencias

Revision ID: 0007_usuarios_motivos
Revises: 0006_columnas_procesos_raps
Create Date: 2026-11-25

Agrega a etapa_productiva.usuarios las columnas que usa la pantalla
Gestión de Usuarios (RF-019) para guardar el motivo y la fecha de la
inactivación o eliminación lógica.

También crea evidencias_archivos.enlace_url (RF-065), que existe en
app/models.py pero ninguna migración anterior creaba: en una base nueva
fallaba cualquier INSERT de evidencias. Es idempotente.
"""
import os
from typing import Sequence, Union

from alembic import context, op

revision: str = "0007_usuarios_motivos"
down_revision: Union[str, None] = "0006_columnas_procesos_raps"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

T = "etapa_productiva.usuarios"
EVID = "etapa_productiva.evidencias_archivos"


def upgrade() -> None:
    if context.is_offline_mode():
        raise RuntimeError("0007_usuarios_motivos no admite el modo --sql (offline).")
    op.execute(f"ALTER TABLE {T} ADD COLUMN IF NOT EXISTS motivo_inactivacion VARCHAR(500)")
    op.execute(f"ALTER TABLE {T} ADD COLUMN IF NOT EXISTS fecha_inactivacion TIMESTAMPTZ")
    op.execute(f"ALTER TABLE {T} ADD COLUMN IF NOT EXISTS motivo_eliminacion VARCHAR(500)")
    op.execute(f"ALTER TABLE {EVID} ADD COLUMN IF NOT EXISTS enlace_url VARCHAR(500)")


def downgrade() -> None:
    if os.getenv("ALEMBIC_ALLOW_DESTRUCTIVE_DOWNGRADE") != "1":
        raise RuntimeError(
            "El downgrade de 0007_usuarios_motivos ELIMINA 3 columnas de usuarios con sus datos "
            "(enlace_url de evidencias se conserva porque la usa el modelo). "
            "Repita con ALEMBIC_ALLOW_DESTRUCTIVE_DOWNGRADE=1 si está seguro."
        )
    op.execute(f"ALTER TABLE {T} DROP COLUMN IF EXISTS motivo_eliminacion")
    op.execute(f"ALTER TABLE {T} DROP COLUMN IF EXISTS fecha_inactivacion")
    op.execute(f"ALTER TABLE {T} DROP COLUMN IF EXISTS motivo_inactivacion")
