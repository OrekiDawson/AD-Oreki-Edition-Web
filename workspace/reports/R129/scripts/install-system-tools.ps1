# R129 系统基础工具批量安装/升级（需管理员权限）
# 用法：以提升权限运行，输出写入 install-system-tools.log
$ErrorActionPreference = 'Continue'
$log = Join-Path $PSScriptRoot 'install-system-tools.log'
function Log($m) { $line = "[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $m; Write-Output $line; Add-Content -LiteralPath $log -Value $line -Encoding utf8 }

"" | Set-Content -LiteralPath $log -Encoding utf8
Log ("started, elevated=" + ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator))

$common = @('--disable-interactivity','--accept-source-agreements','--accept-package-agreements','--silent','--exact')

# 已有 ID：升级（winget upgrade --id）
$upgrades = @(
  'Microsoft.PowerShell',
  'Microsoft.WindowsTerminal',
  'Git.Git',
  'GitHub.cli',
  '7zip.7zip'
)
foreach ($id in $upgrades) {
  Log "UPGRADE $id"
  $out = winget upgrade --id $id @common 2>&1 | Out-String
  Add-Content -LiteralPath $log -Value $out -Encoding utf8
  Log ("exit=$LASTEXITCODE")
}

# 缺失 ID：安装
$installs = @(
  'jqlang.jq',
  'MikeFarah.yq',
  'Ninja-build.Ninja',
  'Kitware.CMake',
  'Skylot.jadx',
  'Rclone.Rclone',
  'JernejSimoncic.Wget'
)
foreach ($id in $installs) {
  Log "INSTALL $id"
  $out = winget install --id $id @common 2>&1 | Out-String
  Add-Content -LiteralPath $log -Value $out -Encoding utf8
  Log ("exit=$LASTEXITCODE")
}

# OpenSSH Server 能力（若未启用）
$cap = Get-WindowsCapability -Online -Name 'OpenSSH.Server*' | Select-Object -First 1
Log ("OpenSSH.Server capability state=" + $cap.State)
if ($cap.State -ne 'Installed') {
  $r = Add-WindowsCapability -Online -Name $cap.Name
  Log ("Add-WindowsCapability exit ok=" + $r.RestartNeeded)
}

Log 'done'
