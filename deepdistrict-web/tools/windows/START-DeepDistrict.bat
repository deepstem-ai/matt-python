@echo off
REM DeepDistrict: start the program that holds your newest data (found automatically).
REM After the first start a "DeepDistrict" icon is on your Desktop - use that from then on.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0START-DeepDistrict.ps1"
timeout /t 4 >nul
