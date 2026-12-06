@echo off
if not exist "%~dp0native-telemetry.mjs" (
  echo Run Install.cmd first. Use this shortcut inside the installed project.
  pause
  exit /b 1
)
cd /d "%~dp0"
start "" /min "%~dp0node-runtime\node.exe" "%~dp0native-telemetry.mjs"
