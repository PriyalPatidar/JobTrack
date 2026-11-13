import os
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Ensure test secret key is configured
os.environ["JWT_SECRET_KEY"] = "test-secret-key-32-chars-long-minimum-secure!"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "60"

from app.core.database import Base
from app.core.security import create_access_token
from app.models.user import User
from app.schemas.auth import UserCreate
from app.services.auth_service import register_user


@pytest.fixture(scope="session")
def test_engine():
    """Create an isolated in-memory SQLite database for the test session."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


@pytest.fixture
def db_session(test_engine):
    """Provide a clean database session per test wrapped in a transaction rollback."""
    connection = test_engine.connect()
    transaction = connection.begin()
    session_factory = sessionmaker(bind=connection, autoflush=False, autocommit=False)
    session = session_factory()

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def user_a(db_session):
    """Fixture creating primary test user A."""
    payload = UserCreate(email="user_a@example.com", password="Password123!")
    return register_user(payload, db_session)


@pytest.fixture
def user_b(db_session):
    """Fixture creating secondary test user B for isolation testing."""
    payload = UserCreate(email="user_b@example.com", password="Password123!")
    return register_user(payload, db_session)


@pytest.fixture
def user_a_token(user_a):
    """JWT bearer token for User A."""
    return create_access_token(user_a.id)


@pytest.fixture
def user_b_token(user_b):
    """JWT bearer token for User B."""
    return create_access_token(user_b.id)
