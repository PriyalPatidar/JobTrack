from datetime import date
import math
from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..models.application import Application
from ..schemas.application import (
    ApplicationCreate,
    ApplicationUpdate,
    ApplicationStatus,
    PaginatedApplications,
    DashboardStats,
)


def list_applications_for_user(
    user_id: int,
    db: Session,
    page: int = 1,
    limit: int = 10,
    q: str | None = None,
    status_filter: ApplicationStatus | None = None,
    deadline_from: date | None = None,
    deadline_to: date | None = None,
    sort_by: str = "applied_date",
    sort_order: str = "desc",
) -> PaginatedApplications:
    """Fetch paginated, filtered, sorted applications belonging strictly to user_id."""
    base_filter = [Application.user_id == user_id]

    if q and q.strip():
        search = f"%{q.strip()}%"
        base_filter.append(
            or_(
                Application.company.ilike(search),
                Application.role.ilike(search),
            )
        )

    if status_filter is not None:
        base_filter.append(Application.status == status_filter)

    if deadline_from is not None:
        base_filter.append(Application.deadline >= deadline_from)

    if deadline_to is not None:
        base_filter.append(Application.deadline <= deadline_to)

    total = (
        db.scalar(
            select(func.count()).select_from(Application).where(*base_filter)
        )
        or 0
    )

    sort_fields = {
        "applied_date": Application.applied_date,
        "deadline": Application.deadline,
        "company": Application.company,
        "role": Application.role,
        "status": Application.status,
        "created_at": Application.created_at,
        "id": Application.id,
    }
    col = sort_fields.get(sort_by, Application.applied_date)
    order_clause = col.asc() if sort_order.lower() == "asc" else col.desc()

    offset = (page - 1) * limit
    stmt = (
        select(Application)
        .where(*base_filter)
        .order_by(order_clause, Application.id.desc())
        .offset(offset)
        .limit(limit)
    )

    items = db.scalars(stmt).all()
    total_pages = math.ceil(total / limit) if total > 0 else 1

    return PaginatedApplications(
        items=items,
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages,
    )


def get_application_by_id(application_id: int, user_id: int, db: Session) -> Application:
    """Retrieve an application ensuring it is owned by user_id."""
    application = db.scalar(
        select(Application).where(
            Application.id == application_id,
            Application.user_id == user_id,
        )
    )
    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )
    return application


def create_application_for_user(payload: ApplicationCreate, user_id: int, db: Session) -> Application:
    """Create a new application associated with user_id."""
    application = Application(
        **payload.model_dump(),
        user_id=user_id,
    )
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


def update_application_for_user(
    application_id: int,
    payload: ApplicationUpdate,
    user_id: int,
    db: Session,
) -> Application:
    """Update fields on an application ensuring ownership."""
    application = get_application_by_id(application_id, user_id, db)

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(application, field, value)

    db.commit()
    db.refresh(application)
    return application


def delete_application_for_user(application_id: int, user_id: int, db: Session) -> None:
    """Delete an application ensuring ownership."""
    application = get_application_by_id(application_id, user_id, db)
    db.delete(application)
    db.commit()


def get_dashboard_stats_for_user(user_id: int, db: Session) -> DashboardStats:
    """Calculate application metrics for user_id."""
    user_filter = Application.user_id == user_id

    total = db.scalar(select(func.count()).select_from(Application).where(user_filter)) or 0
    applied = (
        db.scalar(
            select(func.count())
            .select_from(Application)
            .where(user_filter, Application.status == "Applied")
        )
        or 0
    )
    assessment = (
        db.scalar(
            select(func.count())
            .select_from(Application)
            .where(user_filter, Application.status == "Assessment")
        )
        or 0
    )
    interviews = (
        db.scalar(
            select(func.count())
            .select_from(Application)
            .where(user_filter, Application.status == "Interview")
        )
        or 0
    )
    offers = (
        db.scalar(
            select(func.count())
            .select_from(Application)
            .where(user_filter, Application.status == "Offer")
        )
        or 0
    )
    rejected = (
        db.scalar(
            select(func.count())
            .select_from(Application)
            .where(user_filter, Application.status == "Rejected")
        )
        or 0
    )
    pending = (
        db.scalar(
            select(func.count())
            .select_from(Application)
            .where(
                user_filter,
                Application.status.in_(["Applied", "Assessment", "Interview"]),
            )
        )
        or 0
    )

    return DashboardStats(
        total=total,
        interviews=interviews,
        offers=offers,
        pending=pending,
        applied=applied,
        assessment=assessment,
        rejected=rejected,
    )
