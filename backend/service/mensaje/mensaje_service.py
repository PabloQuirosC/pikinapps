from fastapi import HTTPException
from sqlalchemy.orm import Session

from repository.mensaje import mensaje_repository
from schemas.schemas import (
    MensajeCreate,
    MensajeResponse,
    MensajeStatusUpdate,
    MensajeUpdate,
)


def create_mensaje(db: Session, data: MensajeCreate) -> MensajeResponse:
    payload = data.model_dump()
    payload["status"] = "new"
    created = mensaje_repository.create_mensaje(db, payload)
    return MensajeResponse.model_validate(created)


def get_mensaje(db: Session, mensaje_id: int) -> MensajeResponse:
    value = mensaje_repository.get_mensaje_by_id(db, mensaje_id)
    if not value:
        raise HTTPException(status_code=404, detail="Mensaje no encontrado.")
    return MensajeResponse.model_validate(value)


def get_all_mensajes(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    status_filter: str | None = None,
) -> list[MensajeResponse]:
    rows = mensaje_repository.get_all_mensajes(
        db,
        skip=skip,
        limit=limit,
        status_filter=status_filter,
    )
    return [MensajeResponse.model_validate(value) for value in rows]


def update_mensaje(db: Session, mensaje_id: int, data: MensajeUpdate) -> MensajeResponse:
    value = mensaje_repository.update_mensaje(
        db,
        mensaje_id,
        data.model_dump(exclude_unset=True),
    )
    if not value:
        raise HTTPException(status_code=404, detail="Mensaje no encontrado.")
    return MensajeResponse.model_validate(value)


def update_mensaje_status(
    db: Session,
    mensaje_id: int,
    data: MensajeStatusUpdate,
) -> MensajeResponse:
    value = mensaje_repository.update_mensaje(db, mensaje_id, {"status": data.status})
    if not value:
        raise HTTPException(status_code=404, detail="Mensaje no encontrado.")
    return MensajeResponse.model_validate(value)


def delete_mensaje(db: Session, mensaje_id: int) -> dict:
    if not mensaje_repository.delete_mensaje(db, mensaje_id):
        raise HTTPException(status_code=404, detail="Mensaje no encontrado.")
    return {"message": "Mensaje eliminado exitosamente."}
