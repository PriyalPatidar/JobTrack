from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from ..core.database import get_db
from ..core.rate_limiter import login_rate_limiter
from ..models.user import User
from ..schemas.auth import UserCreate, UserLogin, TokenResponse, UserOut
from ..services.auth_service import register_user, authenticate_user, get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/signup", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def signup(
    payload: UserCreate,
    db: Session = Depends(get_db),
):
    """Register a new user account."""
    return register_user(payload, db)


@router.post("/login", response_model=TokenResponse)
def login(
    request: Request,
    payload: UserLogin,
    db: Session = Depends(get_db),
):
    """Log in with rate limiting protection to prevent brute force attacks."""
    login_rate_limiter.check_rate_limit(request)
    return authenticate_user(payload, db)


@router.get("/me", response_model=UserOut)
def me(
    current_user: User = Depends(get_current_user),
):
    """Return profile details for the currently authenticated user."""
    return current_user
