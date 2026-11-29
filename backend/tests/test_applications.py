from datetime import date, timedelta
import pytest
from fastapi import HTTPException, status
from pydantic import ValidationError

from app.schemas.application import ApplicationCreate, ApplicationUpdate
from app.services.application_service import (
    create_application_for_user,
    delete_application_for_user,
    get_application_by_id,
    get_dashboard_stats_for_user,
    list_applications_for_user,
    update_application_for_user,
)


def test_create_application(db_session, user_a):
    """Test creating an application stores correct fields and user ID."""
    payload = ApplicationCreate(
        company="Microsoft",
        role="Software Engineer",
        status="Applied",
        applied_date=date(2026, 11, 1),
        deadline=date(2026, 11, 30),
        notes="Applied via referral",
    )
    app = create_application_for_user(payload, user_a.id, db_session)

    assert app.id is not None
    assert app.company == "Microsoft"
    assert app.role == "Software Engineer"
    assert app.user_id == user_a.id
    assert app.status == "Applied"


def test_create_application_empty_name():
    """Test validation prevents empty or whitespace-only company or role."""
    with pytest.raises(ValidationError):
        ApplicationCreate(company="   ", role="Engineer")


def test_get_application(db_session, user_a):
    """Test retrieving an application by ID."""
    payload = ApplicationCreate(company="Apple", role="iOS Developer")
    created = create_application_for_user(payload, user_a.id, db_session)

    retrieved = get_application_by_id(created.id, user_a.id, db_session)
    assert retrieved.id == created.id
    assert retrieved.company == "Apple"


def test_get_application_not_found(db_session, user_a):
    """Test retrieving non-existent application raises 404."""
    with pytest.raises(HTTPException) as exc_info:
        get_application_by_id(9999, user_a.id, db_session)

    assert exc_info.value.status_code == status.HTTP_404_NOT_FOUND


def test_list_applications_pagination(db_session, user_a):
    """Test pagination handles page and limit correctly."""
    for i in range(5):
        create_application_for_user(
            ApplicationCreate(company=f"Company {i}", role=f"Role {i}"),
            user_a.id,
            db_session,
        )

    # Page 1, limit 2
    page1 = list_applications_for_user(user_a.id, db_session, page=1, limit=2)
    assert page1.total == 5
    assert len(page1.items) == 2
    assert page1.page == 1
    assert page1.total_pages == 3

    # Page 3, limit 2 (last item)
    page3 = list_applications_for_user(user_a.id, db_session, page=3, limit=2)
    assert len(page3.items) == 1


def test_list_applications_search_and_filters(db_session, user_a):
    """Test searching by keyword and filtering by status and deadline."""
    today = date.today()
    create_application_for_user(
        ApplicationCreate(
            company="Google",
            role="Backend Dev",
            status="Interview",
            deadline=today + timedelta(days=5),
        ),
        user_a.id,
        db_session,
    )
    create_application_for_user(
        ApplicationCreate(
            company="Meta",
            role="Frontend Dev",
            status="Applied",
            deadline=today + timedelta(days=20),
        ),
        user_a.id,
        db_session,
    )

    # Search keyword
    res_search = list_applications_for_user(user_a.id, db_session, q="Backend")
    assert res_search.total == 1
    assert res_search.items[0].company == "Google"

    # Status filter
    res_status = list_applications_for_user(user_a.id, db_session, status_filter="Applied")
    assert res_status.total == 1
    assert res_status.items[0].company == "Meta"

    # Deadline range filter
    res_date = list_applications_for_user(
        user_a.id,
        db_session,
        deadline_to=today + timedelta(days=10),
    )
    assert res_date.total == 1
    assert res_date.items[0].company == "Google"


def test_update_application(db_session, user_a):
    """Test updating application status and fields."""
    app = create_application_for_user(
        ApplicationCreate(company="Netflix", role="Data Engineer"),
        user_a.id,
        db_session,
    )

    updated = update_application_for_user(
        app.id,
        ApplicationUpdate(status="Offer", notes="Received verbal offer"),
        user_a.id,
        db_session,
    )

    assert updated.status == "Offer"
    assert updated.notes == "Received verbal offer"
    assert updated.company == "Netflix"


def test_delete_application(db_session, user_a):
    """Test deleting an application removes it completely."""
    app = create_application_for_user(
        ApplicationCreate(company="Spotify", role="Mobile Engineer"),
        user_a.id,
        db_session,
    )

    delete_application_for_user(app.id, user_a.id, db_session)

    with pytest.raises(HTTPException) as exc_info:
        get_application_by_id(app.id, user_a.id, db_session)

    assert exc_info.value.status_code == status.HTTP_404_NOT_FOUND


def test_dashboard_stats(db_session, user_a):
    """Test dashboard aggregate counts."""
    create_application_for_user(ApplicationCreate(company="C1", role="R1", status="Applied"), user_a.id, db_session)
    create_application_for_user(ApplicationCreate(company="C2", role="R2", status="Interview"), user_a.id, db_session)
    create_application_for_user(ApplicationCreate(company="C3", role="R3", status="Offer"), user_a.id, db_session)

    stats = get_dashboard_stats_for_user(user_a.id, db_session)
    assert stats.total == 3
    assert stats.interviews == 1
    assert stats.offers == 1
    assert stats.pending == 2  # Applied + Interview
    assert stats.applied == 1
    assert stats.assessment == 0
    assert stats.rejected == 0
