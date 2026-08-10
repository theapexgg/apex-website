@echo off
REM Double-click to start local theapex.gg
cd /d "%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0dev.ps1"
pause
