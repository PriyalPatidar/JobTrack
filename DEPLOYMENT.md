# JobTrack — Production Deployment Guide

This guide provides end-to-end instructions for deploying JobTrack on free-tier cloud platforms:
- **Database**: [Neon](https://neon.tech) or [Supabase](https://supabase.com) (Serverless PostgreSQL)
- **Backend API**: [Render](https://render.com) (FastAPI Web Service)
- **Frontend**: [Vercel](https://vercel.com), [Netlify](https://netlify.com) or [GitHub Pages](https://pages.github.com) (Static HTML5/CSS3/Vanilla JS)

---

## 1. Database Setup (Neon or Supabase)

### Option A: Neon (Recommended)
1. Sign up for a free account at [neon.tech](https://neon.tech).
2. Create a new project named `jobtrack`.
3. In the project dashboard, locate the **Connection Details** section.
4. Copy the connection string format:
   ```text
   postgresql://<username>:<password>@<endpoint>.neon.tech/neondb?sslmode=require
   ```
5. JobTrack automatically normalizes `postgres://` or `postgresql://` into psycopg format (`postgresql+psycopg://`).

### Option B: Supabase
1. Create a free project at [supabase.com](https://supabase.com).
2. Under **Project Settings -> Database**, find the **Connection URI**.
3. Use the pooled connection mode or URI string with your database password.

---

## 2. Backend Deployment on Render

1. Sign up or log in to [render.com](https://render.com).
2. Click **New +** -> **Web Service**.
3. Connect your GitHub repository and select the `main` (or `upgrade-v2`) branch.
4. Configure the service settings:
   - **Name**: `jobtrack-api`
   - **Region**: Choose closest to your database (e.g. Oregon or Frankfurt)
   - **Root Directory**: `backend`
   - **Runtime**: `Python`
   - **Build Command**:
     ```bash
     pip install -r requirements.txt && alembic upgrade head
     ```
   - **Start Command**:
     ```bash
     uvicorn app.main:app --host 0.0.0.0 --port $PORT
     ```
   - **Instance Type**: `Free`
5. Add **Environment Variables**:
   | Variable | Value | Description |
   | :--- | :--- | :--- |
   | `DATABASE_URL` | `postgresql+psycopg://...` | Connection URI from Neon/Supabase |
   | `JWT_SECRET_KEY` | `generate-a-random-32-char-string` | Used to cryptographically sign JWTs |
   | `FRONTEND_URL` | `https://your-frontend.vercel.app` | Allowed CORS origin (can update after frontend deploy) |
   | `PYTHON_VERSION` | `3.12.0` | Python runtime version |
6. Click **Deploy Web Service**. Once deployed, copy your API URL (e.g., `https://jobtrack-api.onrender.com`).

---

## 3. Frontend Deployment (Vercel, Netlify, or GitHub Pages)

Because JobTrack uses pure HTML5, CSS3, and Vanilla JavaScript, deployment requires no build command or Node runtime!

### Deploying on Vercel
1. Log in to [vercel.com](https://vercel.com).
2. Click **Add New** -> **Project**, then import your GitHub repository.
3. Configure settings:
   - **Framework Preset**: `Other`
   - **Root Directory**: `frontend`
   - **Build Command**: None (leave empty or override with empty)
   - **Output Directory**: None (leave default `.`)
4. Click **Deploy**. Vercel will deploy instantly with HTTPS (e.g. `https://jobtrack.vercel.app`).
5. *Important*: In `frontend/js/api.js`, update `API_BASE` or set `window.JOBTRACK_API_URL` to your Render backend URL, and update Render's `FRONTEND_URL` to your Vercel URL.

### Deploying on Netlify
1. Log in to [netlify.com](https://netlify.com) and click **Add new site** -> **Import an existing project**.
2. Select your repository.
3. Configuration:
   - **Base directory**: `frontend`
   - **Build command**: None (leave empty)
   - **Publish directory**: `frontend` (or `.` if base directory is set to `frontend`)
4. Click **Deploy Site**. Netlify deploys the static files immediately.

---

## 4. Post-Deployment Verification

1. **Health Check**: Open `https://jobtrack-api.onrender.com/` in your browser. You should see:
   ```json
   {"status":"ok","message":"JobTrack API is running"}
   ```
2. **Interactive Docs**: Verify API endpoints at `https://jobtrack-api.onrender.com/docs`.
3. **Frontend Application**:
   - Open your deployed frontend URL.
   - Register a new account.
   - Add a test job application.
   - Test sorting, status update, search, and pagination.
