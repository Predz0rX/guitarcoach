# Instalador de la App de guitarra de Carlos.
# Instala en G:\AppGuitarraCarlos (nada pesado en C), crea acceso directo en el
# escritorio y conserva la carpeta datos si ya existe (progreso y biblioteca).
# Uso normal: doble clic en Instalar.bat. Sin pedir administrador.
param(
  [string]$Destino = "G:\AppGuitarraCarlos",
  [switch]$NoLaunch
)

$ErrorActionPreference = "Stop"
$Origen = Join-Path $PSScriptRoot "app"
if (-not (Test-Path (Join-Path $Origen "AppGuitarraCarlos.exe"))) {
  Write-Host "No se encontro la carpeta app junto al instalador. Descomprime el paquete completo y vuelve a intentarlo." -ForegroundColor Red
  exit 1
}
if (-not (Test-Path "G:\")) {
  Write-Host "No se ve el disco G en esta PC. Conecta o revisa el disco G y vuelve a intentarlo. No se instalo nada en C." -ForegroundColor Red
  exit 1
}

Write-Host "Instalando App de guitarra de Carlos en $Destino ..."
New-Item -ItemType Directory -Force -Path $Destino | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $Destino "datos") | Out-Null

# Copia la app sin tocar la carpeta datos existente.
Get-ChildItem -Path $Origen -Force | Where-Object { $_.Name -ne "datos" } | ForEach-Object {
  Copy-Item -Path $_.FullName -Destination $Destino -Recurse -Force
}

$Exe = Join-Path $Destino "AppGuitarraCarlos.exe"
$Desktop = [Environment]::GetFolderPath("Desktop")
$ShortcutPath = Join-Path $Desktop "App de guitarra de Carlos.lnk"
$Shell = New-Object -ComObject WScript.Shell
$Shortcut = $Shell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = $Exe
$Shortcut.WorkingDirectory = $Destino
$Shortcut.Description = "GuitarCoach, tu guitarra paso a paso"
$Icono = Join-Path $Destino "guitarcoach.ico"
if (Test-Path $Icono) { $Shortcut.IconLocation = "$Icono,0" }
$Shortcut.Save()

# Desbloquea los archivos descargados para reducir avisos repetidos.
Get-ChildItem -Path $Destino -Recurse -File | Unblock-File -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "Listo. App instalada en $Destino"
Write-Host "Acceso directo creado en el escritorio: App de guitarra de Carlos"
Write-Host "Tus datos viven en $Destino\datos : respalda esa carpeta cuando quieras."
Write-Host ""
Write-Host "Si Windows muestra SmartScreen al abrirla la primera vez:"
Write-Host "  1. Toca Mas informacion."
Write-Host "  2. Toca Ejecutar de todas formas."
Write-Host "Es porque la app es personal y no esta firmada por una empresa."
Write-Host ""
Write-Host "Si el afinador dice que el microfono esta bloqueado:"
Write-Host "  Configuracion de Windows, Privacidad y seguridad, Microfono:"
Write-Host "  activa el acceso al microfono y el de aplicaciones de escritorio."
Write-Host "  Al volver a la app, detecta el cable sola."

if (-not $NoLaunch) {
  Start-Process -FilePath $Exe -WorkingDirectory $Destino
}
