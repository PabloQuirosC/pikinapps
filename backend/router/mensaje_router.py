from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from database.dependencies import get_current_user, get_db
from schemas.schemas import (
    MensajeCreate,
    MensajeResponse,
    MensajeStatusUpdate,
    MensajeUpdate,
)
from service.mensaje.mensaje_service import (
    create_mensaje,
    delete_mensaje,
    get_all_mensajes,
    get_mensaje,
    update_mensaje,
    update_mensaje_status,
)
from utils.auth_middleware import requiere_modulo

router = APIRouter(prefix="/mensajes", tags=["Mensajes"])


@router.post("/", response_model=MensajeResponse, status_code=status.HTTP_201_CREATED)
def submit_mensaje(
    data: MensajeCreate,
    db: Session = Depends(get_db),
):
    """Endpoint público para recibir mensajes desde el formulario de contacto."""
    return create_mensaje(db, data)


@router.get("/", response_model=list[MensajeResponse])
def list_mensajes(
    skip: int = 0,
    limit: int = 100,
    status_filter: str | None = Query(
        default=None,
        alias="status",
        pattern="^(new|read|replied|archived|spam)$",
    ),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") not in {"admin", "editor", "lector"}:
        requiere_modulo("mensajes")(current_user)
    return get_all_mensajes(db, skip=skip, limit=limit, status_filter=status_filter)


@router.get("/{mensaje_id}", response_model=MensajeResponse)
def read_mensaje(
    mensaje_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") not in {"admin", "editor", "lector"}:
        requiere_modulo("mensajes")(current_user)
    return get_mensaje(db, mensaje_id)


@router.put("/{mensaje_id}", response_model=MensajeResponse)
def edit_mensaje(
    mensaje_id: int,
    data: MensajeUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") not in {"admin", "editor"}:
        requiere_modulo("mensajes", "write")(current_user)
    return update_mensaje(db, mensaje_id, data)


@router.patch("/{mensaje_id}/status", response_model=MensajeResponse)
def change_mensaje_status(
    mensaje_id: int,
    data: MensajeStatusUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") not in {"admin", "editor"}:
        requiere_modulo("mensajes", "write")(current_user)
    return update_mensaje_status(db, mensaje_id, data)


@router.delete("/{mensaje_id}")
def remove_mensaje(
    mensaje_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") not in {"admin", "editor"}:
        requiere_modulo("mensajes", "write")(current_user)
    return delete_mensaje(db, mensaje_id)
