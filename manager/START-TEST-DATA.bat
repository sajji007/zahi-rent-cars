@echo off
title Zahi Rent Cars TEST DATA
cd /d "%~dp0"
echo Starting. First start can take one minute...
start "" /min cmd /c "ping -n 13 127.0.0.1 >nul & start http://localhost:4280"
if exist node.exe (node.exe server\index.js --demo) else (node server\index.js --demo)
echo.
echo The program has stopped.
pause
