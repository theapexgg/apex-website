# Start theapex.gg local Vite server and open the browser.
# Double-click or:  powershell -File .\scripts\dev.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path (Join-Path $root 'package.json'))) {
  $root = $PSScriptRoot
  if (-not (Test-Path (Join-Path $root 'package.json'))) {
    Write-Error 'Could not find apex-website package.json'
  }
}

Set-Location $root
$port = 5173
$url = "http://127.0.0.1:$port/"

Write-Host ''
Write-Host '  THE APEX — local dev' -ForegroundColor Yellow
Write-Host "  $url" -ForegroundColor DarkYellow
Write-Host '  Ctrl+C to stop' -ForegroundColor DarkGray
Write-Host ''

if (-not (Test-Path (Join-Path $root 'node_modules'))) {
  Write-Host 'Installing dependencies…' -ForegroundColor DarkGray
  npm install
}

Start-Process $url
npm run dev -- --host 127.0.0.1 --port $port
