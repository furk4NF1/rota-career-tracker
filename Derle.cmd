@echo off
setlocal
cd /d "%~dp0"
where java >nul 2>nul
if errorlevel 1 (echo Java 17 veya uzeri gerekli. & exit /b 1)
where node >nul 2>nul
if errorlevel 1 (echo Node.js 22.18 veya uzeri gerekli. & exit /b 1)
set "ROTA_MVN=mvn.cmd"
where mvn >nul 2>nul
if errorlevel 1 (
  if exist "%~dp0..\..\tools\maven\apache-maven-3.10.0\bin\mvn.cmd" (
    set "ROTA_MVN=%~dp0..\..\tools\maven\apache-maven-3.10.0\bin\mvn.cmd"
  ) else (
    echo Maven PATH uzerinde bulunamadi. Maven kurup terminali yeniden acin.
    exit /b 1
  )
)
set "ROTA_REPO="
if exist "%~dp0..\..\tools\maven-repo" set "ROTA_REPO=-Dmaven.repo.local=%~dp0..\..\tools\maven-repo"
pushd frontend
if not exist node_modules call npm.cmd ci --no-audit --no-fund
if errorlevel 1 exit /b 1
call npm.cmd run build
if errorlevel 1 exit /b 1
popd
node scripts/copy-frontend.mjs
if errorlevel 1 exit /b 1
pushd backend
if defined ROTA_REPO (call "%ROTA_MVN%" "%ROTA_REPO%" -B package) else (call "%ROTA_MVN%" -B package)
if errorlevel 1 exit /b 1
popd
echo Rota hazir. Baslat.cmd ile acabilirsiniz.
