@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo ==============================
echo   文件托管站 - 启动中...
echo ==============================
echo.
node server.js
pause
