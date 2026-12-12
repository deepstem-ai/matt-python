@echo off
REM DeepDistrict: copy ALL data to Documents\DeepDistrict-Backups\<date-time> (nothing is changed or deleted),
REM then write a quick-look page you can open in any browser, even if the program will not start.
cd /d "%~dp0"
if not exist "server\data\deepdistrict.db" (echo No data found in "%~dp0server\data". & pause & exit /b 1)
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HHmm"') do set STAMP=%%i
set "DEST=%USERPROFILE%\Documents\DeepDistrict-Backups\%STAMP%"
mkdir "%DEST%" 2>nul
copy /y "server\data\deepdistrict.db" "%DEST%\" >nul
if exist "server\data\deepdistrict.db-wal" copy /y "server\data\deepdistrict.db-wal" "%DEST%\" >nul
if exist "server\data\deepdistrict.db-shm" copy /y "server\data\deepdistrict.db-shm" "%DEST%\" >nul
echo Data copied to: %DEST%
where python >nul 2>nul && python tools\quicklook.py "%DEST%\deepdistrict.db" "%DEST%\quicklook.html" && start "" "%DEST%\quicklook.html"
explorer "%DEST%"
pause
