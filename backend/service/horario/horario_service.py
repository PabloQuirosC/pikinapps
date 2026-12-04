from sqlalchemy.orm import Session

from repository.horario import horario_repository
from schemas.schemas import HorarioResponse, HorarioUpdate


def _default_horario_payload() -> dict:
    weekday_slots = [
        {"open": "08:00", "close": "12:00"},
        {"open": "13:00", "close": "18:00"},
    ]
    return {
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
        "exceptions": [],
    }


def get_horario(db: Session) -> HorarioResponse:
    horario = horario_repository.get_horario(db)
    if not horario:
        horario = horario_repository.upsert_horario(db, _default_horario_payload())
    return HorarioResponse.model_validate(horario)


def update_horario(db: Session, data: HorarioUpdate) -> HorarioResponse:
    payload = data.model_dump(mode="json")
    updated = horario_repository.upsert_horario(db, payload)
    return HorarioResponse.model_validate(updated)
