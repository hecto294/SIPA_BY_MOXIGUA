"""add columnas inactivacion y eliminacion a usuarios

Revision ID: ccf5b3091152
Revises: 0001_baseline
Create Date: 2026-12-04
"""
from alembic import op
import sqlalchemy as sa


revision = "ccf5b3091152"
down_revision = "0001_baseline"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "usuarios",
        sa.Column("motivo_inactivacion", sa.String(length=500), nullable=True),
        schema="etapa_productiva",
    )
    op.add_column(
        "usuarios",
        sa.Column("fecha_inactivacion", sa.DateTime(timezone=True), nullable=True),
        schema="etapa_productiva",
    )
    op.add_column(
        "usuarios",
        sa.Column("motivo_eliminacion", sa.String(length=500), nullable=True),
        schema="etapa_productiva",
    )


def downgrade() -> None:
    op.drop_column("usuarios", "motivo_eliminacion", schema="etapa_productiva")
    op.drop_column("usuarios", "fecha_inactivacion", schema="etapa_productiva")
    op.drop_column("usuarios", "motivo_inactivacion", schema="etapa_productiva")
