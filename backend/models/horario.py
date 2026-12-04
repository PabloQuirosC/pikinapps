from sqlalchemy import Integer, JSON, String
from sqlalchemy.orm import Mapped, mapped_column

from database.bases import Base


class Horario(Base):
    __tablename__ = "horario"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    timezone: Mapped[str] = mapped_column(String(64), nullable=False, default="America/Costa_Rica")
    days: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    exceptions: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
