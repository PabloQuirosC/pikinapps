from fastapi import APIRouter, Depends, Header, status
from sqlalchemy.orm import Session

from database.dependencies import get_current_user, get_db
from schemas.schemas import ProyectoCreate, ProyectoResponse, ProyectoUpdate
from service.auth.auth_service import verify_token
from service.proyecto.proyecto_service import (
    create_proyecto,
    delete_proyecto,
    get_all_proyectos,
    get_proyecto,
    update_proyecto,
)
from utils.auth_middleware import requiere_modulo

router = APIRouter(prefix="/proyectos", tags=["Proyectos"])


@router.get("/", response_model=list[ProyectoResponse])
def list_proyectos(
    skip: int = 0,
    limit: int = 100,
    include_drafts: bool = False,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    published_only = True
    if include_drafts and authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        try:
            verify_token(token)
            published_only = False
        except Exception:
            published_only = True
    return get_all_proyectos(db, skip=skip, limit=limit, published_only=published_only)


@router.get("/{proyecto_id}", response_model=ProyectoResponse)
def read_proyecto(
    proyecto_id: int,
    db: Session = Depends(get_db),
):
    return get_proyecto(db, proyecto_id)


@router.post("/", response_model=ProyectoResponse, status_code=status.HTTP_201_CREATED)
def add_proyecto(
    data: ProyectoCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") not in {"admin", "editor"}:
        requiere_modulo("proyectos", "write")(current_user)
    return create_proyecto(db, data)


@router.put("/{proyecto_id}", response_model=ProyectoResponse)
def edit_proyecto(
    proyecto_id: int,
    data: ProyectoUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") not in {"admin", "editor"}:
        requiere_modulo("proyectos", "write")(current_user)
    return update_proyecto(db, proyecto_id, data)


@router.delete("/{proyecto_id}")
def remove_proyecto(
    proyecto_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") not in {"admin", "editor"}:
        requiere_modulo("proyectos", "write")(current_user)
    return delete_proyecto(db, proyecto_id)
