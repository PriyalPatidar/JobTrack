import pytest
from fastapi import HTTPException, status
from pydantic import ValidationError

from app.core.rate_limiter import SimpleRateLimiter
from app.core.security import decode_access_token, verify_password
from app.schemas.auth import UserCreate, UserLogin
from app.services.auth_service import authenticate_user, register_user, get_current_user


def test_signup_success(db_session):
    """Test successful user registration with bcrypt password hashing."""
    payload = UserCreate(email="newuser@example.com", password="SecurePassword123")
    user = register_user(payload, db_session)

    assert user.id is not None
    assert user.email == "newuser@example.com"
    # Password must be hashed and never stored in plain text
    assert user.hashed_password != "SecurePassword123"
    assert verify_password("SecurePassword123", user.hashed_password) is True


def test_signup_duplicate_email(db_session, user_a):
    """Test registration fails with 409 Conflict if email is already registered."""
    payload = UserCreate(email=user_a.email, password="AnotherPassword123")

    with pytest.raises(HTTPException) as exc_info:
        register_user(payload, db_session)

    assert exc_info.value.status_code == status.HTTP_409_CONFLICT
    assert "already registered" in exc_info.value.detail.lower()


def test_signup_short_password():
    """Test Pydantic validation rejects passwords shorter than 8 characters."""
    with pytest.raises(ValidationError):
        UserCreate(email="valid@example.com", password="123")


def test_login_success(db_session, user_a):
    """Test valid credentials return a JWT token with correct user ID."""
    payload = UserLogin(email="user_a@example.com", password="Password123!")
    token_response = authenticate_user(payload, db_session)

    assert token_response.access_token is not None
    assert token_response.token_type == "bearer"

    user_id = decode_access_token(token_response.access_token)
    assert user_id == user_a.id


def test_login_wrong_password(db_session, user_a):
    """Test incorrect password raises 401 Unauthorized."""
    payload = UserLogin(email="user_a@example.com", password="WrongPassword999")

    with pytest.raises(HTTPException) as exc_info:
        authenticate_user(payload, db_session)

    assert exc_info.value.status_code == status.HTTP_401_UNAUTHORIZED
    assert "incorrect email or password" in exc_info.value.detail.lower()


def test_login_nonexistent_email(db_session):
    """Test unknown email raises 401 Unauthorized."""
    payload = UserLogin(email="ghost@example.com", password="Password123!")

    with pytest.raises(HTTPException) as exc_info:
        authenticate_user(payload, db_session)

    assert exc_info.value.status_code == status.HTTP_401_UNAUTHORIZED


def test_protected_route_without_token():
    """Test that validating missing or invalid token raises 401 Unauthorized."""
    with pytest.raises(HTTPException) as exc_info:
        decode_access_token("invalid.jwt.token.string")

    assert exc_info.value.status_code == status.HTTP_401_UNAUTHORIZED


def test_login_rate_limiting():
    """Test that exceeding the rate limit raises 429 Too Many Requests."""
    limiter = SimpleRateLimiter(max_requests=3, window_seconds=60)

    class FakeRequest:
        class client:
            host = "10.0.0.99"

    req = FakeRequest()

    # First 3 attempts are allowed
    limiter.check_rate_limit(req)
    limiter.check_rate_limit(req)
    limiter.check_rate_limit(req)

    # 4th attempt should be blocked
    with pytest.raises(HTTPException) as exc_info:
        limiter.check_rate_limit(req)

    assert exc_info.value.status_code == status.HTTP_429_TOO_MANY_REQUESTS
    assert "too many login attempts" in exc_info.value.detail.lower()
