from typing import List, Optional

from sqlalchemy.orm import Session

from models.proyecto import Proyecto


def create_proyecto(db: Session, proyecto_data: dict) -> Proyecto:
    proyecto = Proyecto(**proyecto_data)
    db.add(proyecto)
    db.commit()
    db.refresh(proyecto)
    return proyecto


def get_proyecto_by_id(db: Session, proyecto_id: int) -> Optional[Proyecto]:
    return db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()


def get_all_proyectos(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    published_only: bool = True,
) -> List[Proyecto]:
    query = db.query(Proyecto)
    if published_only:
        query = query.filter(Proyecto.status == "published")
    return (
        query.order_by(Proyecto.sort_order.asc(), Proyecto.id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def update_proyecto(db: Session, proyecto_id: int, proyecto_data: dict) -> Optional[Proyecto]:
    proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not proyecto:
        return None

    for key, value in proyecto_data.items():
        setattr(proyecto, key, value)

    db.commit()
    db.refresh(proyecto)
    return proyecto


def delete_proyecto(db: Session, proyecto_id: int) -> bool:
    proyecto = db.query(Proyecto).filter(Proyecto.id == proyecto_id).first()
    if not proyecto:
        return False

    db.delete(proyecto)
    db.commit()
    return True
