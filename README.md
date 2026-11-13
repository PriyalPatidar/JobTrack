# JobTrack — Production-Ready Job Application Tracker

[![CI Pipeline](https://github.com/priyal-patidar/JobTrack/actions/workflows/ci.yml/badge.svg)](https://github.com/priyal-patidar/JobTrack/actions/workflows/ci.yml)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
<!-- [![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white)](https://www.docker.com) -->
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

JobTrack is a full-stack, production-grade application tracking system designed to organize and streamline your job search. Built with a **React + Vite** frontend, a high-performance **Python FastAPI** backend, **PostgreSQL** persistence managed via **Alembic**, and **JWT authentication** backed by **bcrypt** and rate limiting.

---

## Architecture

```mermaid
graph TD
    User["Web Browser Client"]

    subgraph ClientLayer ["Frontend Layer (Port 5173 / 80)"]
        SPA["React SPA (Vite + Lucide Icons)"]
        Nginx["Nginx Web Server (Docker)"]
    end

    subgraph APILayer ["Backend API Layer (Port 8000)"]
        FastAPIApp["FastAPI Application"]
        CORS["CORS Middleware"]
        RateLimit["Login Rate Limiter (Sliding Window)"]
        AuthRouter["Auth Router (/auth)"]
        AppRouter["Applications Router (/applications)"]
        Security["Security (bcrypt + PyJWT)"]
        Services["Service Layer (Business Logic)"]
        SQLAlchemy["SQLAlchemy 2.0 ORM"]
    end

    subgraph StorageLayer ["Persistence Layer (Port 5432)"]
        Alembic["Alembic Migrations"]
        PostgresDB[("PostgreSQL Database")]
    end

    User -->|HTTP / HTTPS| Nginx
    Nginx --> SPA
    SPA -->|REST API + Bearer JWT| CORS
    CORS --> FastAPIApp
    FastAPIApp --> RateLimit
    RateLimit --> AuthRouter
    FastAPIApp --> AppRouter
    AuthRouter --> Security
    AuthRouter --> Services
    AppRouter --> Services
    Services --> SQLAlchemy
    SQLAlchemy --> PostgresDB
    Alembic -.->|Schema Versioning| PostgresDB
```

---

## Features

- **Multi-Tenant User Isolation**: Strict data segregation ensuring every user can only view, create, edit, or delete their own applications.
- **Enterprise Authentication & Security**:
  - Passwords hashed using industry-standard **bcrypt**.
  - Expiring **JWT access tokens** with cryptographic signature verification.
  - In-memory **sliding-window rate limiting** on the login endpoint to prevent brute-force attacks.
- **Dynamic Application Pipeline**:
  - Track applications across 5 stages: `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`.
  - Inline status updates, deadline tracking, interview scheduling, and custom recruiter notes.
- **Advanced Filtering, Sorting & Pagination**:
  - Live search across company names and job roles.
  - Status filters and date-range deadline filters.
  - Multi-column server-side sorting (newest/oldest applied, company A-Z/Z-A, earliest deadline).
  - Configurable server-side pagination (5, 10, 25 items per page) reducing payload sizes.
- **Live Metrics Dashboard**: Real-time summary cards calculating total applications, active interviews, received offers, and upcoming deadlines.
- **Database Migrations**: Version-controlled database schema using **Alembic** for reproducible migrations in dev and production.
- **Full Automated Test Suite**: Comprehensive tests written with **pytest** covering authentication, CRUD operations, boundary validation, and multi-tenant security isolation.
- **Containerized Deployment**: Multi-stage **Dockerfiles** for backend and frontend orchestrated with **Docker Compose**.
- **CI/CD Integration**: Automated GitHub Actions workflow testing backend and building frontend on every push and pull request.

---

## Tech Stack

| Layer | Technology | Key Libraries |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite | Lucide React, CSS Variables, Native Fetch |
| **Backend** | Python 3.12, FastAPI | Pydantic v2, Uvicorn, Python-Dotenv |
| **Database & ORM** | PostgreSQL 16 (or SQLite fallback) | SQLAlchemy 2.0, Alembic, Psycopg 3 |
| **Security** | JWT, bcrypt | PyJWT, bcrypt, Starlette |
| **Testing** | pytest | pytest, unittest.mock, in-memory SQLite |
| **DevOps & CI** | Docker, Docker Compose, Nginx | GitHub Actions, Multi-stage builds |

---

## API Endpoints Reference

All application endpoints require a `Bearer <token>` header in the `Authorization` header.

| Method | Endpoint | Description | Auth Required | Status Codes |
| :--- | :--- | :--- | :---: | :--- |
| `GET` | `/` | API Health Check | No | `200` |
| `POST` | `/auth/signup` | Register a new user | No | `201`, `409`, `422` |
| `POST` | `/auth/login` | Log in and receive JWT token (rate-limited) | No | `200`, `401`, `429` |
| `GET` | `/auth/me` | Fetch authenticated user profile | Yes | `200`, `401` |
| `GET` | `/applications` | List applications (paginated, sorted, filtered) | Yes | `200`, `401` |
| `POST` | `/applications` | Create a new application | Yes | `201`, `401`, `422` |
| `GET` | `/applications/{id}` | Retrieve application by ID | Yes | `200`, `401`, `404` |
| `PATCH` | `/applications/{id}` | Update application fields or status | Yes | `200`, `401`, `404`, `422` |
| `DELETE` | `/applications/{id}` | Delete application permanently | Yes | `204`, `401`, `404` |
| `GET` | `/dashboard` | Aggregate metrics for authenticated user | Yes | `200`, `401` |

Interactive Swagger documentation is available at `http://localhost:8000/docs` when the backend is running.

---

## Project Structure

```text
JobTrack/
├── .github/
│   └── workflows/
│       └── ci.yml               # GitHub Actions CI workflow
├── backend/
│   ├── alembic/                 # Alembic migration scripts
│   │   ├── versions/
│   │   └── env.py
│   ├── app/
│   │   ├── core/                # Core configurations, database engine, security
│   │   │   ├── config.py
│   │   │   ├── database.py
│   │   │   ├── rate_limiter.py
│   │   │   └── security.py
│   │   ├── models/              # SQLAlchemy 2.0 ORM models
│   │   │   ├── application.py
│   │   │   └── user.py
│   │   ├── routers/             # FastAPI API route controllers
│   │   │   ├── applications.py
│   │   │   └── auth.py
│   │   ├── schemas/             # Pydantic v2 validation models
│   │   │   ├── application.py
│   │   │   └── auth.py
│   │   ├── services/            # Business logic and database transactions
│   │   │   ├── application_service.py
│   │   │   └── auth_service.py
│   │   └── main.py              # Application entrypoint & middleware
│   ├── tests/                   # Automated pytest suite
│   │   ├── conftest.py
│   │   ├── test_applications.py
│   │   ├── test_auth.py
│   │   └── test_isolation.py
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Main Dashboard, Filters & Table UI
│   │   ├── Auth.jsx             # Login & Signup Component
│   │   ├── main.jsx             # React DOM entry
│   │   └── style.css            # Custom responsive styles
│   ├── .dockerignore
│   ├── .env                     # Local frontend environment config
│   ├── Dockerfile               # Multi-stage production build with Nginx
│   ├── nginx.conf               # SPA routing & caching configuration
│   └── package.json
├── docker-compose.yml           # Full-stack orchestration (PostgreSQL + API + UI)
├── DEPLOYMENT.md                # Cloud deployment guide (Render, Vercel, Neon)
└── README.md
```

---

## Local Development Setup

### Prerequisites
- **Python**: 3.11 or newer
- **Node.js**: 18 or newer (LTS recommended)
- **Git**

### 1. Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv .venv

# Windows PowerShell:
.\.venv\Scripts\Activate.ps1

# Linux / macOS:
# source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env from template
cp .env.example .env
```

Edit `backend/.env` to configure your database and JWT secret:
```env
DATABASE_URL=sqlite:///./jobtrack.db
JWT_SECRET_KEY=your_super_secret_jwt_key_at_least_32_characters_long
FRONTEND_URL=http://localhost:5173
```

Run database migrations:
```bash
alembic upgrade head
```

Start the FastAPI server:
```bash
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup

In a separate terminal:
```bash
cd frontend

# Install npm packages
npm install

# Start development server
npm run dev
```

Open your browser at `http://localhost:5173`.

---

## Running with Docker Compose

To launch the complete application stack (PostgreSQL database, FastAPI backend, and Nginx-powered React frontend) with a single command:

```bash
docker compose up --build
```

- **Frontend UI**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **PostgreSQL**: `localhost:5432`

To run in detached mode:
```bash
docker compose up -d
```

To stop containers:
```bash
docker compose down
```

---

## Running Automated Tests

Run the complete test suite using pytest:

```bash
cd backend
pytest -v
```

The test suite runs against an isolated in-memory SQLite database and executes 18 unit and integration tests:
- **Authentication**: User signup, bcrypt password hashing, duplicate email detection, JWT generation, invalid credentials handling, and rate limiting.
- **CRUD Operations**: Application creation, retrieval, updates, status transitions, and deletion.
- **Search & Filter**: Keyword queries, status filtering, deadline range checking, and multi-page pagination.
- **Multi-Tenant Isolation**: Proves that User B cannot read, list, modify, or delete any data created by User A.

---

## Production Deployment

Step-by-step instructions for deploying to free cloud tiers:
- **Neon / Supabase**: Serverless PostgreSQL database
- **Render**: Containerized FastAPI backend web service
- **Vercel / Netlify**: Fast static hosting for the React Single Page App

See [DEPLOYMENT.md](file:///c:/Users/priya/OneDrive/Desktop/JobTrack/DEPLOYMENT.md) for full deployment instructions.

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
