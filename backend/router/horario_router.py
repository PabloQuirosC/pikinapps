from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.dependencies import get_current_user, get_db
from schemas.schemas import HorarioResponse, HorarioUpdate
from service.horario.horario_service import get_horario, update_horario
from utils.auth_middleware import requiere_modulo

router = APIRouter(prefix="/horario", tags=["Horario"])


@router.get("/", response_model=HorarioResponse)
def read_horario(db: Session = Depends(get_db)):
    return get_horario(db)


@router.put("/", response_model=HorarioResponse)
def save_horario(
    data: HorarioUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") not in {"admin", "editor"}:
        requiere_modulo("horario", "write")(current_user)
    return update_horario(db, data)
