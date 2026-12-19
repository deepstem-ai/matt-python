@echo off
REM DeepDistrict - the only file to double-click. Shows a menu: start, update, find data, password, clean up.
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0_files\DeepDistrict-Menu.ps1"
