@echo off
chcp 65001 >nul
if not exist "%~dp0helper\install.ps1" (
    echo Önce zip dosyasının tamamını bir klasöre çıkar, sonra install.bat dosyasını oradan çalıştır.
    echo Extract the whole zip to a folder first, then run install.bat from there.
    pause
    exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0helper\install.ps1"
pause
