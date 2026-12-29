@echo off
chcp 65001 >nul
title Actualizar App de guitarra de Carlos
echo Actualizando tu App de guitarra desde GitHub...
echo Tu progreso y tu biblioteca en la carpeta datos no se tocan.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $base='https://raw.githubusercontent.com/Predz0rX/guitarcoach/main/'; $dest='G:\AppGuitarraCarlos\resources\app'; $files=@('src/app.js','src/audio.js','src/data.js','src/index.html','src/main.js','src/preload.js','src/styles.css','src/version.json'); Get-Process AppGuitarraCarlos -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep -Milliseconds 600; foreach($f in $files){ $url=$base+$f; $out=Join-Path $dest ($f -replace '/','\'); New-Item -ItemType Directory -Force -Path (Split-Path $out) | Out-Null; Invoke-WebRequest -Uri $url -OutFile ($out+'.nuevo') -UseBasicParsing; Move-Item -Force ($out+'.nuevo') $out; Write-Host ('Actualizado: '+$f) }; Write-Host ''; Write-Host 'Listo. Abriendo tu app actualizada...'; Start-Process 'G:\AppGuitarraCarlos\AppGuitarraCarlos.exe' -WorkingDirectory 'G:\AppGuitarraCarlos'"
echo.
echo Si algo salio en rojo, mandale una captura a Jarvis.
pause
