@echo off
title Zahi Rent Cars
cd /d "%~dp0"
echo Starting. First start can take one minute...
start "" /min cmd /c "ping -n 13 127.0.0.1 >nul & start http://localhost:4270"
if exist node.exe (node.exe server\index.js) else (node server\index.js)
echo.
echo The program has stopped.
pause
