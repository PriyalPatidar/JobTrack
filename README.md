# JobTrack – Job Application Tracker

A full-stack Job Application Tracker that helps users organize, manage, and track their job applications from a single dashboard.

Built with **HTML, CSS, Vanilla JavaScript, Python, FastAPI, and SQLite**, JobTrack provides a simple interface to manage applications, monitor recruitment progress, and keep track of important deadlines.

---

## Overview

Managing multiple job applications across different companies and platforms can become difficult.

JobTrack solves this problem by providing a centralized platform where users can:

- Track all their job applications in one place.
- Monitor application status throughout the recruitment process.
- Manage interview dates and application deadlines.
- Search, filter, and organize applications.
- View application statistics through an interactive dashboard.
- Securely manage their personal job application data.

---

## Features

### 1. User Authentication
- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Protected application routes.
- User-specific data isolation.

### 2. Application Management
- Add new job applications.
- Edit existing application details.
- Delete applications.
- Store company name, job role, application date, deadline, interview date, job URL, and notes.
- Track application status.

### 3. Application Status Tracking

Track applications across five stages:

- Applied
- Assessment
- Interview
- Offer
- Rejected

### 4. Interactive Dashboard
- View total job applications.
- Monitor applications by status.
- Visualize the application pipeline.
- Get an overview of recruitment progress.

### 5. Search and Filtering
- Search applications by company or job role.
- Filter applications by status.
- Organize and review application records.

### 6. Backend and Database
- RESTful APIs built using FastAPI.
- SQLite database for persistent storage.
- SQLAlchemy ORM for database operations.
- JWT authentication and authorization.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Python, FastAPI |
| Database | SQLite |
| ORM | SQLAlchemy |
| Authentication | JWT, bcrypt |
| API Communication | Fetch API |
| API Documentation | Swagger UI |
| Testing | Pytest |
| Version Control | Git, GitHub |

---

## Project Architecture

```text
                  User
                   |
                   v
             Web Browser
                   |
                   v
       HTML + CSS + Vanilla JavaScript
                   |
                   | Fetch API / HTTP
                   v
              FastAPI Backend
                   |
          ---------------------
          |                   |
          v                   v
     Authentication      Application APIs
       (JWT, bcrypt)       (CRUD Operations)
          |                   |
          ---------------------
                   |
                   v
              SQLAlchemy
                   |
                   v
              SQLite DB
```

---

## Project Structure

```text
JobTrack/
│
├── backend/
│   ├── app/
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── database.py
│   │   │   ├── security.py
│   │   │   └── rate_limiter.py
│   │   │
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   │
│   ├── tests/
│   └── requirements.txt
│
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── signup.html
│   ├── dashboard.html
│   ├── applications.html
│   │
│   ├── css/
│   │   ├── style.css
│   │   ├── auth.css
│   │   ├── dashboard.css
│   │   └── applications.css
│   │
│   └── js/
│       ├── api.js
│       ├── auth.js
│       ├── dashboard.js
│       └── applications.js
│
├── .github/
├── DEPLOYMENT.md
└── README.md
```

---

## Getting Started

Follow these steps to run JobTrack locally on Windows.

### Prerequisites

Make sure you have installed:

- Python 3.11 or above
- Git
- Web browser
- VS Code (recommended)

### 1. Clone the Repository

```bash
git clone https://github.com/PriyalPatidar/JobTrack.git

cd JobTrack
```

### 2. Backend Setup

Open a terminal and navigate to the backend folder:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate the virtual environment in Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the required dependencies:

```bash
python -m pip install -r requirements.txt
```

Start the FastAPI backend:

```bash
uvicorn app.main:app --reload
```

Backend will run at:

`http://127.0.0.1:8000`

### 3. Frontend Setup

Open a second terminal and navigate to the frontend folder:

```bash
cd frontend
```

Start the local frontend server:

```bash
python -m http.server 5500
```

Open the application in your browser:

`http://127.0.0.1:5500/index.html`

**Important:** Keep both backend and frontend terminals running while using the application.

---

## API Documentation

FastAPI provides interactive API documentation through Swagger UI.

Once the backend is running, visit:

`http://127.0.0.1:8000/docs`

### Main API
