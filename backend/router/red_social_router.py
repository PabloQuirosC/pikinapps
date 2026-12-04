from fastapi import APIRouter, Depends, Header, status
from sqlalchemy.orm import Session

from database.dependencies import get_current_user, get_db
from schemas.schemas import RedSocialCreate, RedSocialResponse, RedSocialUpdate
from service.auth.auth_service import verify_token
from service.red_social.red_social_service import (
    create_red_social,
    delete_red_social,
    get_all_redes_sociales,
    get_red_social,
    update_red_social,
)
from utils.auth_middleware import requiere_modulo

router = APIRouter(prefix="/redes-sociales", tags=["Redes Sociales"])


@router.get("/", response_model=list[RedSocialResponse])
def list_redes_sociales(
    skip: int = 0,
    limit: int = 100,
    include_hidden: bool = False,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    visible_only = True
    if include_hidden and authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        try:
            verify_token(token)
            visible_only = False
        except Exception:
            visible_only = True
    return get_all_redes_sociales(db, skip=skip, limit=limit, visible_only=visible_only)


@router.get("/{red_social_id}", response_model=RedSocialResponse)
def read_red_social(
    red_social_id: int,
    db: Session = Depends(get_db),
):
    return get_red_social(db, red_social_id)


@router.post("/", response_model=RedSocialResponse, status_code=status.HTTP_201_CREATED)
def add_red_social(
    data: RedSocialCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") not in {"admin", "editor"}:
        requiere_modulo("redes_sociales", "write")(current_user)
    return create_red_social(db, data)


@router.put("/{red_social_id}", response_model=RedSocialResponse)
def edit_red_social(
    red_social_id: int,
    data: RedSocialUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") not in {"admin", "editor"}:
        requiere_modulo("redes_sociales", "write")(current_user)
    return update_red_social(db, red_social_id, data)


@router.delete("/{red_social_id}")
def remove_red_social(
    red_social_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") not in {"admin", "editor"}:
        requiere_modulo("redes_sociales", "write")(current_user)
    return delete_red_social(db, red_social_id)
