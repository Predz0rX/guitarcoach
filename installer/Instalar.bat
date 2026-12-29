@echo off
chcp 65001 >nul
title Instalar App de guitarra de Carlos
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Instalar-AppGuitarraCarlos.ps1"
echo.
pause
