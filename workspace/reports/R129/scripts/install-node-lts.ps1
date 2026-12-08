# R129 安装官方 Node.js LTS 到系统位置（需管理员）
$ErrorActionPreference = 'Continue'
$log = Join-Path $PSScriptRoot 'install-node-lts.log'
function Log($m) { $line = "[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $m; Write-Output $line; Add-Content -LiteralPath $log -Value $line -Encoding utf8 }
"" | Set-Content -LiteralPath $log
Log 'INSTALL OpenJS.NodeJS.LTS 26.13.1'
$out = winget install --id OpenJS.NodeJS.LTS --exact --silent --disable-interactivity --accept-source-agreements --accept-package-agreements 2>&1 | Out-String
Add-Content -LiteralPath $log -Value $out -Encoding utf8
Log ("exit=" + $LASTEXITCODE)
if (Test-Path 'C:\Program Files\nodejs\node.exe') { Log ('node=' + (& 'C:\Program Files\nodejs\node.exe' --version)) }
Log 'done'
