@echo off
REM DeepDistrict: check and fix everything in one go (keeps every bit of your data).
REM Keep this file, fix_all.py, find_data.py and the newest deepdistrict-web-v*.zip together (e.g. in Downloads).
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
where python >nul 2>nul && (python "%~dp0fix_all.py" %*) || (py "%~dp0fix_all.py" %*)
pause
