from typing import List, Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from models.mensaje import Mensaje


def create_mensaje(db: Session, mensaje_data: dict) -> Mensaje:
    """Crear un nuevo mensaje de contacto."""
    mensaje = Mensaje(**mensaje_data)
    db.add(mensaje)
    db.commit()
    db.refresh(mensaje)
    return mensaje


def get_mensaje_by_id(db: Session, mensaje_id: int) -> Optional[Mensaje]:
    """Obtener un mensaje por ID."""
    return db.query(Mensaje).filter(Mensaje.id == mensaje_id).first()


def get_all_mensajes(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    status_filter: Optional[str] = None,
) -> List[Mensaje]:
    """Listar mensajes ordenados del más reciente al más antiguo."""
    query = db.query(Mensaje)
    if status_filter:
        query = query.filter(Mensaje.status == status_filter)
    return (
        query.order_by(Mensaje.created_at.desc(), Mensaje.id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def update_mensaje(db: Session, mensaje_id: int, mensaje_data: dict) -> Optional[Mensaje]:
    """Actualizar un mensaje existente."""
    mensaje = db.query(Mensaje).filter(Mensaje.id == mensaje_id).first()
    if not mensaje:
        return None

    for key, value in mensaje_data.items():
        if value is not None:
            setattr(mensaje, key, value)

    db.commit()
    db.refresh(mensaje)
    return mensaje


def delete_mensaje(db: Session, mensaje_id: int) -> bool:
    """Eliminar un mensaje por ID."""
    mensaje = db.query(Mensaje).filter(Mensaje.id == mensaje_id).first()
    if not mensaje:
        return False

    db.delete(mensaje)
    db.commit()
    return True


def count_mensajes(db: Session, status_filter: Optional[str] = None) -> int:
    """Contar total de mensajes (opcionalmente filtrado por estado)."""
    query = db.query(func.count(Mensaje.id))
    if status_filter:
        query = query.filter(Mensaje.status == status_filter)
    return int(query.scalar() or 0)
