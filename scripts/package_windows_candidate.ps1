[CmdletBinding()]
param(
    [Parameter(Mandatory)][string] $TargetDirectory,
    [Parameter(Mandatory)][string] $OutputDirectory
)

$ErrorActionPreference = 'Stop'
$sourceRoot = Split-Path -Parent $PSScriptRoot
$target = 'x86_64-pc-windows-msvc'
$version = python (Join-Path $PSScriptRoot 'check_mod_version.py')
if ($LASTEXITCODE -ne 0) { throw '统一版本校验失败' }
$sourceSha = git -C $sourceRoot rev-parse HEAD
if ($LASTEXITCODE -ne 0 -or $sourceSha -cnotmatch '^[a-f0-9]{40}$') { throw '无法绑定实际源码提交' }
git -C $sourceRoot diff --quiet HEAD --
if ($LASTEXITCODE -ne 0) { throw '候选源码含未提交的跟踪改动' }

$release = Join-Path $TargetDirectory "$target/release"
$binary = Get-Item -LiteralPath (Join-Path $release 'oreki-client.exe')
if ($binary.VersionInfo.ProductVersion -cne $version) {
    throw "可执行文件版本 $($binary.VersionInfo.ProductVersion) 与 VERSION $version 不一致"
}
$installers = @(Get-ChildItem -LiteralPath (Join-Path $release 'bundle/nsis') -File -Filter '*-setup.exe')
if ($installers.Count -ne 1) { throw '未找到唯一 NSIS 安装包' }
$installer = $installers[0]
if ($installer.Length -le 0 -or $installer.Name -notlike "*_${version}_x64-setup.exe") {
    throw "NSIS 安装包名称或大小不符合候选版本：$($installer.Name)"
}
if (Test-Path -LiteralPath $OutputDirectory) { throw '复用输出目录可能混入旧安装包' }
New-Item -ItemType Directory -Path $OutputDirectory | Out-Null
Copy-Item -LiteralPath $installer.FullName -Destination $OutputDirectory
$copied = Get-Item -LiteralPath (Join-Path $OutputDirectory $installer.Name)
[ordered]@{
    source_sha = $sourceSha
    mod_version = $version
    target = $target
    installer = $copied.Name
    bytes = $copied.Length
    sha256 = (Get-FileHash -LiteralPath $copied.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    app_executable = $binary.Name
    app_sha256 = (Get-FileHash -LiteralPath $binary.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    install_acceptance = 'NOT RUN'
} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $OutputDirectory 'manifest.json') -Encoding utf8NoBOM
