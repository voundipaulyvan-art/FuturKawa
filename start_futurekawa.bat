@echo off
chcp 65001 >nul
title FuturKawa - Lanceur complet

cls
echo.
echo ============================================================
echo    FuturKawa - Demarrage complet du systeme
echo ============================================================
echo.

REM --- Demarrage des conteneurs existants ---
echo [1/5] Demarrage des conteneurs principaux...
docker start futurekawa-postgres >nul 2>&1
docker start futurekawa-postgres-equateur >nul 2>&1
docker start futurekawa-mosquitto-equateur >nul 2>&1
docker start futurekawa-api-equateur >nul 2>&1
docker start backend-siege-backend-siege-1 >nul 2>&1
docker start futurekawa-alerting >nul 2>&1
echo       OK - Conteneurs principaux demarres
echo.

REM --- Backend Bresil ---
echo [2/5] Demarrage du backend Bresil...
docker start futurekawa-postgres-bresil >nul 2>&1
docker start futurekawa-mosquitto-bresil >nul 2>&1
docker start futurekawa-api-bresil >nul 2>&1
echo       OK - Backend Bresil demarre
echo.

REM --- Backend Colombie ---
echo [3/5] Demarrage du backend Colombie...
cd /d "C:\Users\admin\Desktop\FuturKawa-main (2)\FuturKawa-main\backend-colombie"
docker compose up -d >nul 2>&1
echo       OK - Backend Colombie demarre
echo.

REM --- Attente que tout soit pret ---
echo [4/5] Attente initialisation (15 secondes)...
timeout /t 15 /nobreak >nul
echo       OK - Systeme pret
echo.

REM --- Lancement du Frontend ---
echo [5/5] Demarrage du Frontend...
start "FuturKawa Frontend" cmd /k "cd /d "C:\Users\admin\Desktop\FuturKawa-main (2)\FuturKawa-main\Frontend" && npm run dev"
echo       OK - Frontend en cours de demarrage...
echo.

echo ============================================================
echo  Tout est pret ! Le systeme FuturKawa est operationnel.
echo.
echo  Services disponibles :
echo  - Frontend        : http://localhost:5173
echo  - Backend Siege   : http://localhost:3000/api
echo  - Backend Equateur: http://localhost:3002/api
echo  - Backend Bresil  : http://localhost:3001/api
echo  - Backend Colombie: http://localhost:3003/api
echo  - Alerting API    : http://localhost:4000/api
echo.
echo  Pour arreter : fermer toutes les fenetres et stopper Docker
echo ============================================================
echo.
pause
