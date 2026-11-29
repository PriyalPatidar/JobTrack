@echo off
setlocal enabledelayedexpansion

:: ============================================================================
:: JobTrack - One-Click Launcher for Windows
:: Starts FastAPI backend on port 8000 & HTTP frontend on port 5500 in separate windows
:: ============================================================================

title JobTrack Launcher
color 0B

echo.
echo ==============================================================
echo                 JobTrack - Full-Stack Launcher
echo ==============================================================
echo.

:: 1. Detect project root directory automatically
set "PROJECT_ROOT=%~dp0"
cd /d "%PROJECT_ROOT%"
echo [1/5] Project directory detected:
echo       %PROJECT_ROOT%

:: 2. Detect Python and Virtual Environment
echo.
echo [2/5] Checking Python installation and virtual environment...

set "PYTHON_EXE="
set "VENV_ACTIVATE="

if exist "%PROJECT_ROOT%backend\.venv\Scripts\python.exe" (
    set "PYTHON_EXE=%PROJECT_ROOT%backend\.venv\Scripts\python.exe"
    set "VENV_ACTIVATE=%PROJECT_ROOT%backend\.venv\Scripts\activate.bat"
    echo       Found virtual environment in: backend\.venv
) else if exist "%PROJECT_ROOT%.venv\Scripts\python.exe" (
    set "PYTHON_EXE=%PROJECT_ROOT%.venv\Scripts\python.exe"
    set "VENV_ACTIVATE=%PROJECT_ROOT%.venv\Scripts\activate.bat"
    echo       Found virtual environment in: .venv
) else if exist "%PROJECT_ROOT%backend\venv\Scripts\python.exe" (
    set "PYTHON_EXE=%PROJECT_ROOT%backend\venv\Scripts\python.exe"
    set "VENV_ACTIVATE=%PROJECT_ROOT%backend\venv\Scripts\activate.bat"
    echo       Found virtual environment in: backend\venv
) else if exist "%PROJECT_ROOT%venv\Scripts\python.exe" (
    set "PYTHON_EXE=%PROJECT_ROOT%venv\Scripts\python.exe"
    set "VENV_ACTIVATE=%PROJECT_ROOT%venv\Scripts\activate.bat"
    echo       Found virtual environment in: venv
) else (
    where python >nul 2>&1
    if !errorlevel! equ 0 (
        set "PYTHON_EXE=python"
        echo       Using system Python from PATH
    ) else (
        color 0C
        echo.
        echo ==============================================================
        echo  [ERROR] Python is not installed or not in your system PATH!
        echo ==============================================================
        echo  Please install Python 3.11+ from https://www.python.org/
        echo  Make sure to check "Add Python to PATH" during installation.
        echo.
        pause
        exit /b 1
    )
)

:: Verify Python executable works
"%PYTHON_EXE%" --version >nul 2>&1
if !errorlevel! neq 0 (
    color 0C
    echo.
    echo ==============================================================
    echo  [ERROR] Failed to execute Python: "%PYTHON_EXE%"
    echo ==============================================================
    echo  Please verify your Python installation or virtual environment.
    echo.
    pause
    exit /b 1
)

:: 3. Check backend dependencies
echo.
echo [3/5] Checking backend dependencies...
"%PYTHON_EXE%" -c "import fastapi, uvicorn, sqlalchemy, pydantic, jwt, bcrypt" >nul 2>&1
if !errorlevel! neq 0 (
    color 0C
    echo.
    echo ==============================================================
    echo  [ERROR] Required backend dependencies are missing!
    echo ==============================================================
    echo  Please install dependencies by running:
    echo.
    echo    cd backend
    if defined VENV_ACTIVATE (
        echo    call "%VENV_ACTIVATE%"
    )
    echo    pip install -r requirements.txt
    echo.
    pause
    exit /b 1
)
echo       Backend dependencies verified.

:: Ensure backend\.env exists
if not exist "%PROJECT_ROOT%backend\.env" (
    if exist "%PROJECT_ROOT%backend\.env.example" (
        copy "%PROJECT_ROOT%backend\.env.example" "%PROJECT_ROOT%backend\.env" >nul
        echo       Created backend\.env from template.
    )
)

:: Free ports 8000 and 5500 if occupied by previous/stale instances
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8000" ^| findstr "LISTENING"') do (
    echo       Freeing port 8000 - terminating previous instance PID %%a
    taskkill /F /T /PID %%a >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5500" ^| findstr "LISTENING"') do (
    echo       Freeing port 5500 - terminating previous instance PID %%a
    taskkill /F /T /PID %%a >nul 2>&1
)

:: 4. Start FastAPI backend in a separate terminal window
echo.
echo [4/5] Launching FastAPI backend server on http://127.0.0.1:8000...
if defined VENV_ACTIVATE (
    start "JobTrack - Backend API (Port 8000)" cmd /k "title JobTrack Backend && cd /d "%PROJECT_ROOT%backend" && call "%VENV_ACTIVATE%" && echo ============================================================== && echo   JobTrack Backend API - FastAPI && echo   URL:  http://127.0.0.1:8000 && echo   Docs: http://127.0.0.1:8000/docs && echo ============================================================== && echo. && python -m uvicorn app.main:app --reload"
) else (
    start "JobTrack - Backend API (Port 8000)" cmd /k "title JobTrack Backend && cd /d "%PROJECT_ROOT%backend" && echo ============================================================== && echo   JobTrack Backend API - FastAPI && echo   URL:  http://127.0.0.1:8000 && echo   Docs: http://127.0.0.1:8000/docs && echo ============================================================== && echo. && "%PYTHON_EXE%" -m uvicorn app.main:app --reload"
)

:: 5. Start Frontend server in a separate terminal window
echo.
echo [5/5] Launching HTTP frontend server on http://127.0.0.1:5500...
start "JobTrack - Frontend (Port 5500)" cmd /k "title JobTrack Frontend && cd /d "%PROJECT_ROOT%frontend" && echo ============================================================== && echo   JobTrack Frontend - Static Web Server && echo   URL: http://127.0.0.1:5500/index.html && echo ============================================================== && echo. && "%PYTHON_EXE%" -m http.server 5500"

:: Wait 3 seconds for servers to initialize
echo.
echo Waiting for servers to initialize...
ping 127.0.0.1 -n 4 >nul

:: Automatically open browser to frontend URL
echo Opening JobTrack in browser...
start http://127.0.0.1:5500/index.html

echo.
echo ==============================================================
echo   JobTrack is now running successfully!
echo ==============================================================
echo   Frontend URL: http://127.0.0.1:5500/index.html
echo   Backend URL:  http://127.0.0.1:8000
echo   Swagger Docs: http://127.0.0.1:8000/docs
echo ==============================================================
echo.
echo   Keep both terminal windows open while using the app.
echo   To stop JobTrack, simply close both terminal windows.
echo.
echo Closing launcher in 4 seconds...
ping 127.0.0.1 -n 5 >nul
exit /b 0
