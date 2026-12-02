@echo off
setlocal
cd /d "%~dp0"

start "Telegram Video Player" /D "%~dp0" cmd /k "npm run dev"

powershell -NoProfile -ExecutionPolicy Bypass -Command "$url = 'http://localhost:3000'; for ($i = 0; $i -lt 60; $i++) { try { $response = Invoke-WebRequest -Uri $url -TimeoutSec 2; if ($response.StatusCode -ge 200) { $browser = Get-Command msedge.exe -ErrorAction SilentlyContinue; if (-not $browser) { $browser = Get-Command chrome.exe -ErrorAction SilentlyContinue }; if ($browser) { Start-Process -FilePath $browser.Source -ArgumentList ('--app=' + $url) } else { Start-Process $url }; exit 0 } } catch { }; Start-Sleep -Seconds 2 }; Write-Host 'The app did not respond at http://localhost:3000. Check the server window for an error.' -ForegroundColor Red; Read-Host 'Press Enter to close'"
