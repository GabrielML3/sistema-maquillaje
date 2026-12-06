@echo off
chcp 65001 >nul
title Punto Chic - Sistema de Maquillaje

set "PROYECTO=%~dp0"
if "%PROYECTO:~-1%"=="\" set "PROYECTO=%PROYECTO:~0,-1%"

echo ==============================================
echo     Punto Chic - Sistema de Maquillaje
echo ==============================================
echo.
echo [1/3] Iniciando servidor Backend (Django)...
start "Punto Chic - Backend (Django)" /min /D "%PROYECTO%" cmd /k "venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000"

echo [2/3] Iniciando servidor Frontend (React + Vite)...
start "Punto Chic - Frontend (Vite)" /min /D "%PROYECTO%\frontend" cmd /k "npm run dev"

echo [3/3] Esperando a que los servicios arranquen...
timeout /t 4 /nobreak >nul

echo Abriendo Punto Chic en el navegador...
start "" "http://localhost:5173"

exit
