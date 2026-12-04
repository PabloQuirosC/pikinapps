"""add horario and red_social tables

Revision ID: 20261204_add_horario_redes
Revises: 20261029_add_habilidades
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261204_add_horario_redes"
down_revision: Union[str, Sequence[str], None] = "20261029_add_habilidades"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "horario",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("timezone", sa.String(length=64), nullable=False),
        sa.Column("days", sa.JSON(), nullable=False),
        sa.Column("exceptions", sa.JSON(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    horario = sa.table(
        "horario",
        sa.column("id", sa.Integer),
        sa.column("timezone", sa.String),
        sa.column("days", sa.JSON),
        sa.column("exceptions", sa.JSON),
    )
    weekday_slots = [
        {"open": "08:00", "close": "12:00"},
        {"open": "13:00", "close": "18:00"},
    ]
    op.bulk_insert(
        horario,
        [
            {
                "id": 1,
                "timezone": "America/Costa_Rica",
                "days": [
                    {"day": 0, "enabled": False, "slots": []},
                    {"day": 1, "enabled": True, "slots": weekday_slots},
                    {"day": 2, "enabled": True, "slots": weekday_slots},
                    {"day": 3, "enabled": True, "slots": weekday_slots},
                    {"day": 4, "enabled": True, "slots": weekday_slots},
                    {"day": 5, "enabled": True, "slots": [{"open": "08:00", "close": "16:00"}]},
                    {"day": 6, "enabled": True, "slots": [{"open": "09:00", "close": "12:00"}]},
                ],
                "exceptions": [
                    {"date": "2026-12-25", "label": "Navidad", "closed": True},
                    {"date": "2027-01-01", "label": "Año Nuevo", "closed": True},
                ],
            }
        ],
    )

    op.create_table(
        "red_social",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("network", sa.String(length=30), nullable=False),
        sa.Column("url", sa.String(length=255), nullable=False),
        sa.Column("visible", sa.Boolean(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    red_social = sa.table(
        "red_social",
        sa.column("network", sa.String),
        sa.column("url", sa.String),
        sa.column("visible", sa.Boolean),
        sa.column("sort_order", sa.Integer),
    )
    op.bulk_insert(
        red_social,
        [
            {"network": "linkedin", "url": "https://linkedin.com", "visible": True, "sort_order": 0},
            {"network": "github", "url": "https://github.com", "visible": True, "sort_order": 1},
            {"network": "instagram", "url": "https://instagram.com", "visible": True, "sort_order": 2},
            {"network": "x", "url": "https://x.com", "visible": True, "sort_order": 3},
            {"network": "whatsapp", "url": "https://wa.me/50600000000", "visible": True, "sort_order": 4},
            {"network": "youtube", "url": "https://youtube.com", "visible": True, "sort_order": 5},
            {"network": "facebook", "url": "https://facebook.com", "visible": False, "sort_order": 6},
        ],
    )


def downgrade() -> None:
    op.drop_table("red_social")
    op.drop_table("horario")
