from typing import List, Optional

from sqlalchemy.orm import Session

from models.red_social import RedSocial


def create_red_social(db: Session, red_social_data: dict) -> RedSocial:
    red_social = RedSocial(**red_social_data)
    db.add(red_social)
    db.commit()
    db.refresh(red_social)
    return red_social


def get_red_social_by_id(db: Session, red_social_id: int) -> Optional[RedSocial]:
    return db.query(RedSocial).filter(RedSocial.id == red_social_id).first()


def get_all_redes_sociales(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    visible_only: bool = True,
) -> List[RedSocial]:
    query = db.query(RedSocial)
    if visible_only:
        query = query.filter(RedSocial.visible.is_(True))
    return (
        query.order_by(RedSocial.sort_order.asc(), RedSocial.id.asc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def update_red_social(
    db: Session,
    red_social_id: int,
    red_social_data: dict,
) -> Optional[RedSocial]:
    red_social = db.query(RedSocial).filter(RedSocial.id == red_social_id).first()
    if not red_social:
        return None

    for key, value in red_social_data.items():
        setattr(red_social, key, value)

    db.commit()
    db.refresh(red_social)
    return red_social


def delete_red_social(db: Session, red_social_id: int) -> bool:
    red_social = db.query(RedSocial).filter(RedSocial.id == red_social_id).first()
    if not red_social:
        return False

    db.delete(red_social)
    db.commit()
    return True
