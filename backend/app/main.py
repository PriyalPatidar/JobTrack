from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .core.config import FRONTEND_URL
from .core.database import Base, engine
from .routers import auth_router, applications_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle events: prepare database on startup."""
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

# CORS configuration
allowed_origins = [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:5175",
    "http://127.0.0.1:5175",
]

if FRONTEND_URL:
    allowed_origins.append(FRONTEND_URL.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount modular routers
app.include_router(auth_router)
app.include_router(applications_router)


@app.get("/", tags=["Health"])
def health_check():
    return {"status": "ok", "message": "JobTrack API is running"}
