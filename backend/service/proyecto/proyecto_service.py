from fastapi import HTTPException
from sqlalchemy.orm import Session

from repository.proyecto import proyecto_repository
from schemas.schemas import ProyectoCreate, ProyectoResponse, ProyectoUpdate


def _clean_optional_url(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


def create_proyecto(db: Session, data: ProyectoCreate) -> ProyectoResponse:
    payload = data.model_dump()
    payload["url"] = _clean_optional_url(payload.get("url"))
    payload["repo_url"] = _clean_optional_url(payload.get("repo_url"))
    created = proyecto_repository.create_proyecto(db, payload)
    return ProyectoResponse.model_validate(created)


def get_proyecto(db: Session, proyecto_id: int) -> ProyectoResponse:
    value = proyecto_repository.get_proyecto_by_id(db, proyecto_id)
    if not value:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado.")
    return ProyectoResponse.model_validate(value)


def get_all_proyectos(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    published_only: bool = True,
) -> list[ProyectoResponse]:
    rows = proyecto_repository.get_all_proyectos(
        db,
        skip=skip,
        limit=limit,
        published_only=published_only,
    )
    return [ProyectoResponse.model_validate(row) for row in rows]


def update_proyecto(db: Session, proyecto_id: int, data: ProyectoUpdate) -> ProyectoResponse:
    payload = data.model_dump(exclude_unset=True)
    if "url" in payload:
        payload["url"] = _clean_optional_url(payload["url"])
    if "repo_url" in payload:
        payload["repo_url"] = _clean_optional_url(payload["repo_url"])
    updated = proyecto_repository.update_proyecto(db, proyecto_id, payload)
    if not updated:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado.")
    return ProyectoResponse.model_validate(updated)


def delete_proyecto(db: Session, proyecto_id: int) -> dict:
    if not proyecto_repository.delete_proyecto(db, proyecto_id):
        raise HTTPException(status_code=404, detail="Proyecto no encontrado.")
    return {"message": "Proyecto eliminado exitosamente."}
