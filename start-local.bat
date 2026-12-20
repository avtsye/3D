@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  start "Architectural Atlas Server" /min cmd /c "cd /d ""%~dp0"" && py -m http.server 8765 --bind 127.0.0.1"
) else (
  where python >nul 2>nul
  if errorlevel 1 (
    echo Python was not found. Install Python once, then run this file again.
    pause
    exit /b 1
  )
  start "Architectural Atlas Server" /min cmd /c "cd /d ""%~dp0"" && python -m http.server 8765 --bind 127.0.0.1"
)
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8765/"
echo Atlas is running locally. Close the server window to stop it.
