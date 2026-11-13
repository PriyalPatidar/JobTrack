from contextlib import asynccontextmanager
from datetime import date
import math
import os
from typing import Annotated

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Query, Response, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, inspect, or_, select, text
from sqlalchemy.orm import Session

load_dotenv()

from .auth_routes import router as auth_router, get_current_user
from .database import Base, engine, get_db
from .models import Application, User
from .schemas import (
    ApplicationCreate,
    ApplicationOut,
    ApplicationUpdate,
    ApplicationStatus,
    PaginatedApplications,
    DashboardStats,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure database schema is ready on startup
    try:
        Base.metadata.create_all(bind=engine)
    except Exception as exc:
        print(f"Database initialization notice: {exc}")
    yield


app = FastAPI(
    title="JobTrack API",
    version="0.2.0",
    description="Full-stack job application tracker API with PostgreSQL, JWT Auth, and pagination",
    lifespan=lifespan,
)

app.include_router(auth_router)

frontend_url = os.getenv("FRONTEND_URL", "")

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:5175",
    "http://127.0.0.1:5175",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

if frontend_url:
    allowed_origins.append(frontend_url.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DbSession = Annotated[Session, Depends(get_db)]


@app.get("/", tags=["Health"])
def health_check():
    return {"status": "ok", "message": "JobTrack API is running"}


@app.get(
    "/applications",
    response_model=PaginatedApplications,
    tags=["Applications"],
)
def list_applications(
    db: DbSession,
    current_user: User = Depends(get_current_user),
    page: int = Query(default=1, ge=1, description="Page number (1-indexed)"),
    limit: int = Query(default=10, ge=1, le=100, description="Items per page"),
    q: str | None = Query(default=None, max_length=120, description="Search company or role"),
    status: ApplicationStatus | None = Query(default=None, description="Filter by status"),
    deadline_from: date | None = Query(default=None, description="Filter deadlines on or after date"),
    deadline_to: date | None = Query(default=None, description="Filter deadlines on or before date"),
    sort_by: str = Query(default="applied_date", description="Sort field: applied_date, deadline, company, role, status, created_at"),
    sort_order: str = Query(default="desc", pattern="^(asc|desc)$", description="Sort order: asc or desc"),
):
    """List applications owned exclusively by the authenticated user with search, filtering, sorting, and pagination."""
    # Strict user isolation: user can only see their own applications
    base_filter = [Application.user_id == current_user.id]

    if q and q.strip():
        search = f"%{q.strip()}%"
        base_filter.append(
            or_(
                Application.company.ilike(search),
                Application.role.ilike(search),
            )
        )

    if status is not None:
        base_filter.append(Application.status == status)

    if deadline_from is not None:
        base_filter.append(Application.deadline >= deadline_from)

    if deadline_to is not None:
        base_filter.append(Application.deadline <= deadline_to)

    # Count total records matching filters
    total = (
        db.scalar(
            select(func.count())
            .select_from(Application)
            .where(*base_filter)
        )
        or 0
    )

    # Sorting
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


@app.get(
    "/applications/{application_id}",
    response_model=ApplicationOut,
    tags=["Applications"],
)
def get_application(
    application_id: int,
    db: DbSession,
    current_user: User = Depends(get_current_user),
):
    """Get single application by ID ensuring user ownership."""
    application = db.scalar(
        select(Application).where(
            Application.id == application_id,
            Application.user_id == current_user.id,
        )
    )

    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )

    return application


@app.get(
    "/dashboard",
    response_model=DashboardStats,
    tags=["Dashboard"],
)
def dashboard(
    db: DbSession,
    current_user: User = Depends(get_current_user),
):
    """Get aggregate metrics for the logged-in user."""
    user_filter = Application.user_id == current_user.id

    total = (
        db.scalar(
            select(func.count())
            .select_from(Application)
            .where(user_filter)
        )
        or 0
    )

    interviews = (
        db.scalar(
            select(func.count())
            .select_from(Application)
            .where(
                user_filter,
                Application.status == "Interview",
            )
        )
        or 0
    )

    offers = (
        db.scalar(
            select(func.count())
            .select_from(Application)
            .where(
                user_filter,
                Application.status == "Offer",
            )
        )
        or 0
    )

    pending = (
        db.scalar(
            select(func.count())
            .select_from(Application)
            .where(
                user_filter,
                Application.status.in_(
                    ["Applied", "Assessment", "Interview"]
                ),
            )
        )
        or 0
    )

    return DashboardStats(
        total=total,
        interviews=interviews,
        offers=offers,
        pending=pending,
    )


@app.post(
    "/applications",
    response_model=ApplicationOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Applications"],
)
def create_application(
    payload: ApplicationCreate,
    db: DbSession,
    current_user: User = Depends(get_current_user),
):
    """Create a new job application belonging to the authenticated user."""
    application = Application(
        **payload.model_dump(),
        user_id=current_user.id,
    )

    db.add(application)
    db.commit()
    db.refresh(application)

    return application


@app.patch(
    "/applications/{application_id}",
    response_model=ApplicationOut,
    tags=["Applications"],
)
def update_application(
    application_id: int,
    payload: ApplicationUpdate,
    db: DbSession,
    current_user: User = Depends(get_current_user),
):
    """Update fields of an application belonging to the authenticated user."""
    application = db.scalar(
        select(Application).where(
            Application.id == application_id,
            Application.user_id == current_user.id,
        )
    )

    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(application, field, value)

    db.commit()
    db.refresh(application)

    return application


@app.delete(
    "/applications/{application_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    tags=["Applications"],
)
def delete_application(
    application_id: int,
    db: DbSession,
    current_user: User = Depends(get_current_user),
):
    """Delete an application belonging to the authenticated user."""
    application = db.scalar(
        select(Application).where(
            Application.id == application_id,
            Application.user_id == current_user.id,
        )
    )

    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )

    db.delete(application)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)
