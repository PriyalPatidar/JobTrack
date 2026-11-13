from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from ..core.database import get_db
from ..models.user import User
from ..schemas.application import (
    ApplicationCreate,
    ApplicationOut,
    ApplicationUpdate,
    ApplicationStatus,
    PaginatedApplications,
    DashboardStats,
)
from ..services.auth_service import get_current_user
from ..services.application_service import (
    list_applications_for_user,
    get_application_by_id,
    create_application_for_user,
    update_application_for_user,
    delete_application_for_user,
    get_dashboard_stats_for_user,
)

router = APIRouter(tags=["Applications"])
DbSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


@router.get("/applications", response_model=PaginatedApplications)
def list_applications(
    db: DbSession,
    current_user: CurrentUser,
    page: int = Query(default=1, ge=1, description="Page number (1-indexed)"),
    limit: int = Query(default=10, ge=1, le=100, description="Items per page"),
    q: str | None = Query(default=None, max_length=120, description="Search company or role"),
    status: ApplicationStatus | None = Query(default=None, description="Filter by status"),
    deadline_from: date | None = Query(default=None, description="Deadline on or after date"),
    deadline_to: date | None = Query(default=None, description="Deadline on or before date"),
    sort_by: str = Query(default="applied_date", description="Sort field"),
    sort_order: str = Query(default="desc", pattern="^(asc|desc)$", description="Sort order"),
):
    """List applications owned exclusively by the authenticated user with search, filtering, sorting, and pagination."""
    return list_applications_for_user(
        user_id=current_user.id,
        db=db,
        page=page,
        limit=limit,
        q=q,
        status_filter=status,
        deadline_from=deadline_from,
        deadline_to=deadline_to,
        sort_by=sort_by,
        sort_order=sort_order,
    )


@router.get("/applications/{application_id}", response_model=ApplicationOut)
def get_application(
    application_id: int,
    db: DbSession,
    current_user: CurrentUser,
):
    """Get single application by ID ensuring user ownership."""
    return get_application_by_id(application_id, current_user.id, db)


@router.get("/dashboard", response_model=DashboardStats)
def dashboard(
    db: DbSession,
    current_user: CurrentUser,
):
    """Get aggregate application metrics for the logged-in user."""
    return get_dashboard_stats_for_user(current_user.id, db)


@router.post(
    "/applications",
    response_model=ApplicationOut,
    status_code=status.HTTP_201_CREATED,
)
def create_application(
    payload: ApplicationCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    """Create a new job application belonging to the authenticated user."""
    return create_application_for_user(payload, current_user.id, db)


@router.patch("/applications/{application_id}", response_model=ApplicationOut)
def update_application(
    application_id: int,
    payload: ApplicationUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    """Update fields of an application belonging to the authenticated user."""
    return update_application_for_user(application_id, payload, current_user.id, db)


@router.delete(
    "/applications/{application_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_application(
    application_id: int,
    db: DbSession,
    current_user: CurrentUser,
):
    """Delete an application belonging to the authenticated user."""
    delete_application_for_user(application_id, current_user.id, db)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
