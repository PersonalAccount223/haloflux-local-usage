@echo off
chcp 65001 >nul
"%~dp0node-runtime\node.exe" "%~dp0install.mjs" %*
if errorlevel 1 (
  pause
  exit /b 1
)
pause
