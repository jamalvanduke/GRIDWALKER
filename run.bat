@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is needed: https://nodejs.org & pause & exit /b 1)
start "" /b cmd /c "timeout /t 1 >nul & start http://localhost:8000"
node tools\serve.js 8000
pause
