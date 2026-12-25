@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>&1
if %errorlevel%==0 (
  start "JARVIS Server" cmd /k "py -3 server.py"
) else (
  where python >nul 2>&1
  if errorlevel 1 (
    echo Python 3 was not found. Install Python 3 and enable "Add Python to PATH".
    pause
    exit /b 1
  )
  start "JARVIS Server" cmd /k "python server.py"
)

timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:8000"
echo JARVIS is starting. Keep the JARVIS Server window open while using it.
endlocal
