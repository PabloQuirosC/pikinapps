from fastapi import HTTPException
from sqlalchemy.orm import Session

from repository.red_social import red_social_repository
from schemas.schemas import RedSocialCreate, RedSocialResponse, RedSocialUpdate


def create_red_social(db: Session, data: RedSocialCreate) -> RedSocialResponse:
    created = red_social_repository.create_red_social(db, data.model_dump())
    return RedSocialResponse.model_validate(created)


def get_red_social(db: Session, red_social_id: int) -> RedSocialResponse:
    value = red_social_repository.get_red_social_by_id(db, red_social_id)
    if not value:
        raise HTTPException(status_code=404, detail="Red social no encontrada.")
    return RedSocialResponse.model_validate(value)


def get_all_redes_sociales(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    visible_only: bool = True,
) -> list[RedSocialResponse]:
    rows = red_social_repository.get_all_redes_sociales(
        db,
        skip=skip,
        limit=limit,
        visible_only=visible_only,
    )
    return [RedSocialResponse.model_validate(row) for row in rows]


def update_red_social(
    db: Session,
    red_social_id: int,
    data: RedSocialUpdate,
) -> RedSocialResponse:
    payload = data.model_dump(exclude_unset=True)
    updated = red_social_repository.update_red_social(db, red_social_id, payload)
    if not updated:
        raise HTTPException(status_code=404, detail="Red social no encontrada.")
    return RedSocialResponse.model_validate(updated)


def delete_red_social(db: Session, red_social_id: int) -> dict:
    if not red_social_repository.delete_red_social(db, red_social_id):
        raise HTTPException(status_code=404, detail="Red social no encontrada.")
    return {"message": "Red social eliminada exitosamente."}
