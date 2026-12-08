# R129 系统级（Machine）PATH 治理：去重、删除失效条目、保留官方安装位置
# 需管理员权限；执行前自动备份。
$ErrorActionPreference = 'Stop'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupPath = "C:\Users\Oreki\AD-Oreki-Edition\reports\R129\evidence\machine-path-backup-$stamp.txt"
New-Item -ItemType Directory -Force -Path (Split-Path $backupPath) | Out-Null

$old = [Environment]::GetEnvironmentVariable('Path','Machine')
Set-Content -LiteralPath $backupPath -Value $old -Encoding utf8

$entries = New-Object System.Collections.Generic.List[string]
foreach ($raw in ($old -split ';')) {
  $e = $raw.Trim()
  if ([string]::IsNullOrWhiteSpace($e)) { continue }
  # 展开可识别变量后再判定存在性
  $expanded = [Environment]::ExpandEnvironmentVariables($e)
  if (-not (Test-Path -LiteralPath $expanded)) { continue }          # 删除失效条目（如裸 "Bandizip"）
  if ($entries | Where-Object { $_ -ieq $e }) { continue }           # 大小写无关去重
  $entries.Add($e)
}

# 规范化顺序：系统目录在前，工具链在后
$ordered = @(
  'C:\Windows\system32',
  'C:\Windows',
  'C:\Windows\System32\Wbem',
  'C:\Windows\System32\WindowsPowerShell\v1.0\',
  'C:\Windows\System32\OpenSSH\',
  'C:\Program Files\dotnet\',
  'C:\Program Files\Bandizip',
  'C:\Program Files (x86)\NVIDIA Corporation\PhysX\Common',
  'C:\Program Files\NVIDIA Corporation\NVIDIA App\NvDLISR',
  'C:\Program Files\WSL\',
  'C:\Program Files\Microsoft SQL Server\170\Tools\Binn\',
  'C:\Program Files\Microsoft SQL Server\Client SDK\ODBC\170\Tools\Binn\',
  'C:\Program Files (x86)\Windows Kits\10\Windows Performance Toolkit\',
  'C:\Program Files\Git\cmd',
  'C:\Program Files\GitHub CLI\',
  'C:\Program Files\CMake\bin',
  'C:\Program Files\nodejs\',
  'C:\Program Files\Java\jdk-27.0.1.0.3\bin',
  'C:\Program Files\Common Files\Oracle\Java\javapath',
  'C:\ProgramData\chocolatey\bin'
)
$final = New-Object System.Collections.Generic.List[string]
foreach ($o in $ordered) { if ($entries | Where-Object { $_ -ieq $o }) { $final.Add($o) } }
foreach ($e in $entries) { if (-not ($final | Where-Object { $_ -ieq $e })) { $final.Add($e) } }

$new = ($final -join ';')
[Environment]::SetEnvironmentVariable('Path', $new, 'Machine')

# 回读校验
$readBack = [Environment]::GetEnvironmentVariable('Path','Machine')
$result = [pscustomobject]@{
  oldCount      = ($old -split ';' | Where-Object { $_ -and $_.Trim() }).Count
  newCount      = ($readBack -split ';' | Where-Object { $_ -and $_.Trim() }).Count
  backup        = $backupPath
  duplicates    = @($readBack -split ';' | ForEach-Object { $_.Trim() } | Group-Object | Where-Object Count -gt 1).Count
  invalid       = @($readBack -split ';' | ForEach-Object { $_.Trim() } | Where-Object { $_ -and -not (Test-Path -LiteralPath ([Environment]::ExpandEnvironmentVariables($_))) }).Count
  containsBandizipBare = ($readBack -split ';' | Where-Object { $_.Trim() -eq 'Bandizip' }).Count
}
$result | ConvertTo-Json | Set-Content -LiteralPath "C:\Users\Oreki\AD-Oreki-Edition\reports\R129\evidence\machine-path-result.json" -Encoding utf8
$result | Format-List
