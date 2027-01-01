@echo off
chcp 65001 >nul
if not exist "%~dp0helper\uninstall.ps1" (
    echo Önce zip dosyasının tamamını bir klasöre çıkar, sonra uninstall.bat dosyasını oradan çalıştır.
    echo Extract the whole zip to a folder first, then run uninstall.bat from there.
    pause
    exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0helper\uninstall.ps1"
pause
