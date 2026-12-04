from typing import Optional

from sqlalchemy.orm import Session

from models.horario import Horario


def get_horario(db: Session) -> Optional[Horario]:
    return db.query(Horario).filter(Horario.id == 1).first()


def upsert_horario(db: Session, horario_data: dict) -> Horario:
    horario = db.query(Horario).filter(Horario.id == 1).first()
    if not horario:
        horario = Horario(id=1, **horario_data)
        db.add(horario)
    else:
        for key, value in horario_data.items():
            setattr(horario, key, value)

    db.commit()
    db.refresh(horario)
    return horario
