# JobTrack — Production-Ready Job Application Tracker

[![CI Pipeline](https://github.com/priyal-patidar/JobTrack/actions/workflows/ci.yml/badge.svg)](https://github.com/priyal-patidar/JobTrack/actions/workflows/ci.yml)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

JobTrack is a full-stack, production-grade application tracking system designed to organize and streamline your job search. Built with a modern **HTML5, CSS3 & Vanilla JavaScript** frontend, a high-performance **Python FastAPI** backend, **PostgreSQL** persistence managed via **Alembic**, and **JWT authentication** backed by **bcrypt** and rate limiting.

---

## Architecture

```mermaid
graph TD
    User["Web Browser Client"]

    subgraph ClientLayer ["Frontend Layer (Port 3000 / Static)"]
        VanillaUI["Pure HTML5 + CSS3 + Vanilla JS"]
        FetchAPI["Native Fetch API Client"]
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

    User -->|HTTP| VanillaUI
    VanillaUI --> FetchAPI
    FetchAPI -->|REST API + Bearer JWT| CORS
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
| **Frontend** | HTML5, CSS3, Vanilla JavaScript | Native Fetch API, CSS Variables, SVG Icons |
| **Backend** | Python 3.12, FastAPI | Pydantic v2, Uvicorn, Python-Dotenv |
| **Database & ORM** | PostgreSQL 16 (or SQLite fallback) | SQLAlchemy 2.0, Alembic, Psycopg 3 |
| **Security** | JWT, bcrypt | PyJWT, bcrypt, Starlette |
| **Testing** | pytest | pytest, unittest.mock, in-memory SQLite |
| **CI/CD** | GitHub Actions | Syntax validation, asset verification |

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
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── css/
│   │   ├── applications.css     # Applications table, filters & modal styles
│   │   ├── auth.css             # Login & Signup form styling
│   │   ├── dashboard.css        # Metric cards & pipeline widgets
│   │   └── style.css            # Core design system, variables & layout
│   ├── js/
│   │   ├── api.js               # API client, JWT handler, toasts & helpers
│   │   ├── applications.js      # CRUD, inline status updates & pagination
│   │   ├── auth.js              # Authentication controller & password meter
│   │   └── dashboard.js         # Metrics, recent apps & pipeline summary
│   ├── applications.html        # Applications tracking view
│   ├── dashboard.html           # Main metrics dashboard
│   ├── index.html               # Gateway redirect
│   ├── login.html               # Sign in page
│   └── signup.html              # Account registration page
├── DEPLOYMENT.md                # Cloud deployment guide (Render, Vercel, Neon)
├── run_jobtrack.bat             # One-click launcher script for Windows
└── README.md
```

---

## Quick Start (Windows — One Double-Click)

You can launch the entire JobTrack stack (FastAPI backend + Vanilla JS frontend) with **one double-click**:

1. Open your `JobTrack` project folder in Windows Explorer.
2. Double-click **`run_jobtrack.bat`**.
3. The launcher will automatically:
   - Detect project paths and Python virtual environment (`backend\.venv`).
   - Verify backend dependencies and configuration.
   - Start the **FastAPI Backend** on `http://127.0.0.1:8000` in a dedicated terminal window.
   - Start the **Static Frontend** on `http://127.0.0.1:5500` in a dedicated terminal window.
   - Automatically open your default browser to **`http://127.0.0.1:5500/index.html`**.

### Application URLs

| Service | URL | Description |
| :--- | :--- | :--- |
| **Frontend UI** | [http://127.0.0.1:5500/index.html](http://127.0.0.1:5500/index.html) | Main Dashboard & Applications Tracker |
| **Backend API** | [http://127.0.0.1:8000](http://127.0.0.1:8000) | FastAPI Root & Health Check Endpoint |
| **Interactive Docs** | [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) | Swagger UI for interactive API testing |

### How to Stop the Servers
- Keep both terminal windows open while using JobTrack.
- To shut down, simply close both terminal windows (or press `Ctrl + C` in each).

### Troubleshooting Common Errors

- **"Python is not installed or not in your system PATH"**:
  Download and install Python 3.11+ from [python.org](https://www.python.org/). Make sure to check **"Add Python to PATH"** in the installer.
- **"Required backend dependencies are missing"**:
  Open a terminal in `backend/`, activate your virtual environment (`.\.venv\Scripts\Activate.ps1`), and run `pip install -r requirements.txt`.
- **"Port 8000 or 5500 already in use"**:
  Check if a previous server instance is still running:
  ```powershell
  Get-NetTCPConnection -LocalPort 8000, 5500
  ```
  Close the corresponding terminal window or terminate the PID.

---

## Manual Local Development Setup

### Prerequisites
- **Python**: 3.11 or newer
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
FRONTEND_URL=http://localhost:3000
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

The frontend is built with pure HTML5, CSS3, and Vanilla JavaScript—no npm build step or Node.js runtime required!

To serve the frontend on `http://localhost:3000`:

```bash
cd frontend

# Using Python's built-in HTTP server:
python -m http.server 3000
```

Open your browser at `http://localhost:3000` (or open `frontend/index.html` directly in your browser).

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
