@echo off
chcp 65001 >nul
title FuturKawa - Lanceur complet

cls
echo.
echo ============================================================
echo    FuturKawa - Demarrage complet du systeme
echo ============================================================
echo.

REM --- Verification des droits administrateur (necessaire pour winnat) ---
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [ERREUR] Ce script doit etre lance en tant qu'ADMINISTRATEUR.
    echo          Clic droit sur start_futurekawa.bat -^> "Executer en tant qu'administrateur"
    echo.
    pause
    exit /b 1
)

REM --- Correctif reservation de ports Windows (winnat) ---
echo [1/7] Correction des reservations de ports Windows...
net stop winnat >nul 2>&1
net start winnat >nul 2>&1
echo       OK - Service winnat redemarre
echo.

REM --- Demarrage de Jenkins ---
echo [2/7] Demarrage de Jenkins...
docker start jenkins >nul 2>&1
echo       OK - Jenkins demarre (http://localhost:8080)
echo.

REM --- Demarrage des conteneurs principaux (siege + alerting) ---
echo [3/7] Demarrage des conteneurs principaux...
docker start futurekawa-postgres >nul 2>&1
docker start backend-siege-backend-siege-1 >nul 2>&1
docker start futurekawa-alerting >nul 2>&1
echo       OK - Conteneurs principaux demarres
echo.

REM --- Backend Equateur (force-recreate pour garantir le mapping de ports) ---
echo [4/7] Demarrage du backend Equateur...
cd /d "C:\Users\admin\Desktop\FuturKawa-main (2)\FuturKawa-main\backend-equateur"
docker compose up -d --force-recreate >nul 2>&1
echo       OK - Backend Equateur demarre
echo.

REM --- Backend Bresil (force-recreate pour garantir le mapping de ports) ---
echo [5/7] Demarrage du backend Bresil...
cd /d "C:\Users\admin\Desktop\FuturKawa-main (2)\FuturKawa-main\backend-bresil"
docker compose up -d --force-recreate >nul 2>&1
echo       OK - Backend Bresil demarre
echo.

REM --- Backend Colombie (force-recreate pour garantir le mapping de ports) ---
echo [6/7] Demarrage du backend Colombie...
cd /d "C:\Users\admin\Desktop\FuturKawa-main (2)\FuturKawa-main\backend-colombie"
docker compose up -d --force-recreate >nul 2>&1
echo       OK - Backend Colombie demarre
echo.

REM --- Attente que tout soit pret ---
echo [7/7] Attente initialisation (15 secondes)...
timeout /t 15 /nobreak >nul
echo       OK - Systeme pret
echo.

REM --- Lancement du Frontend ---
echo Demarrage du Frontend...
start "FuturKawa Frontend" cmd /k "cd /d "C:\Users\admin\Desktop\FuturKawa-main (2)\FuturKawa-main\Frontend" && npm run dev"
echo       OK - Frontend en cours de demarrage...
echo.

REM --- Verification finale de l'etat des conteneurs ---
echo ============================================================
echo  Verification de l'etat des conteneurs :
echo ============================================================
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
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
echo  - Jenkins         : http://localhost:8080
echo.
echo  Verifie ci-dessus que chaque backend pays affiche bien un port
echo  du type 0.0.0.0:XXXX-^>XXXX (et pas juste XXXX/tcp) - sinon
echo  relance ce script.
echo.
echo  Pour arreter : fermer toutes les fenetres et stopper Docker
echo ============================================================
echo.
pause
