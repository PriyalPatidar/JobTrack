# JobTrack — Production Deployment Guide

This guide provides end-to-end instructions for deploying JobTrack on free-tier cloud platforms:
- **Database**: [Neon](https://neon.tech) or [Supabase](https://supabase.com) (Serverless PostgreSQL)
- **Backend API**: [Render](https://render.com) (FastAPI Web Service)
- **Frontend SPA**: [Vercel](https://vercel.com) or [Netlify](https://netlify.com) (React + Vite)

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

## 3. Frontend Deployment (Vercel or Netlify)

### Deploying on Vercel
1. Log in to [vercel.com](https://vercel.com).
2. Click **Add New** -> **Project**, then import your GitHub repository.
3. Configure the build settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Expand **Environment Variables**:
   | Key | Value |
   | :--- | :--- |
   | `VITE_API_URL` | `https://jobtrack-api.onrender.com` |
5. Click **Deploy**. Vercel will build and assign an SSL URL (e.g. `https://jobtrack.vercel.app`).
6. *Important*: Go back to Render and update the backend's `FRONTEND_URL` variable to your Vercel URL to enable strict CORS security.

### Deploying on Netlify
1. Log in to [netlify.com](https://netlify.com) and click **Add new site** -> **Import an existing project**.
2. Select your repository.
3. Configuration:
   - **Base directory**: `frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
4. Add environment variable `VITE_API_URL` pointing to your Render backend.
5. In `frontend/public/_redirects` (or Netlify settings), add:
   ```text
   /*    /index.html   200
   ```
   to support client-side routing.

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
