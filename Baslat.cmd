@echo off
cd /d "%~dp0"
if not exist backend\target\career-tracker.jar call Derle.cmd
if errorlevel 1 (pause & exit /b 1)
node scripts/start.mjs
if errorlevel 1 pause
