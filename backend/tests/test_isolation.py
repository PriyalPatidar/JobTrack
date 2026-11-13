import pytest
from fastapi import HTTPException, status

from app.schemas.application import ApplicationCreate, ApplicationUpdate
from app.services.application_service import (
    create_application_for_user,
    delete_application_for_user,
    get_application_by_id,
    list_applications_for_user,
    update_application_for_user,
)


def test_user_a_cannot_read_or_edit_user_b_data(db_session, user_a, user_b):
    """
    Critical security test:
    Verify strict multi-tenant data isolation:
    1. User A creates private applications.
    2. User B creates private applications.
    3. User B cannot see User A's applications in listings.
    4. User B cannot fetch User A's application by ID (returns 404).
    5. User B cannot update User A's application (returns 404).
    6. User B cannot delete User A's application (returns 404).
    7. User A's application remains safe and unmodified.
    """
    # 1. User A creates an application
    app_a = create_application_for_user(
        ApplicationCreate(
            company="Secret Defense Corp",
            role="Security Analyst",
            status="Interview",
            notes="Confidential interview notes for User A",
        ),
        user_a.id,
        db_session,
    )

    # 2. User B creates an application
    app_b = create_application_for_user(
        ApplicationCreate(
            company="Public Retail Co",
            role="Cashier",
            status="Applied",
            notes="User B public application",
        ),
        user_b.id,
        db_session,
    )

    # 3. User B lists applications: must NOT contain User A's application
    user_b_list = list_applications_for_user(user_b.id, db_session)
    assert user_b_list.total == 1
    assert user_b_list.items[0].id == app_b.id
    assert user_b_list.items[0].company == "Public Retail Co"
    # Ensure no trace of User A's data
    for item in user_b_list.items:
        assert item.id != app_a.id
        assert item.company != "Secret Defense Corp"

    # 4. User B attempts to read User A's application directly
    with pytest.raises(HTTPException) as exc_get:
        get_application_by_id(app_a.id, user_b.id, db_session)
    assert exc_get.value.status_code == status.HTTP_404_NOT_FOUND

    # 5. User B attempts to modify User A's application
    with pytest.raises(HTTPException) as exc_update:
        update_application_for_user(
            app_a.id,
            ApplicationUpdate(company="Hacked Company", status="Rejected"),
            user_b.id,
            db_session,
        )
    assert exc_update.value.status_code == status.HTTP_404_NOT_FOUND

    # 6. User B attempts to delete User A's application
    with pytest.raises(HTTPException) as exc_delete:
        delete_application_for_user(app_a.id, user_b.id, db_session)
    assert exc_delete.value.status_code == status.HTTP_404_NOT_FOUND

    # 7. Verify User A's application is untouched
    verified_app_a = get_application_by_id(app_a.id, user_a.id, db_session)
    assert verified_app_a.id == app_a.id
    assert verified_app_a.company == "Secret Defense Corp"
    assert verified_app_a.status == "Interview"
    assert verified_app_a.notes == "Confidential interview notes for User A"
