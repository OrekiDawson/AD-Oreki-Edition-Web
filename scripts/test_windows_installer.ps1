[CmdletBinding()]
param(
    [Parameter(Mandatory)][string] $CandidateDirectory,
    [Parameter(Mandatory)][string] $ReceiptDirectory
)

$ErrorActionPreference = 'Stop'
if (-not $IsWindows -or $env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted') {
    throw '仅允许在临时 GitHub 托管 Windows Runner 安装候选'
}
if ($env:GITHUB_SHA -cnotmatch '^[a-f0-9]{40}$' -or -not $env:RUNNER_TEMP) {
    throw '缺少可信的 Runner 源码 SHA 或临时目录'
}
if (Test-Path -LiteralPath $ReceiptDirectory) { throw '验收输出目录已存在' }
New-Item -ItemType Directory -Path $ReceiptDirectory | Out-Null

$manifest = Get-Content -Raw -LiteralPath (Join-Path $CandidateDirectory 'manifest.json') | ConvertFrom-Json
$receipt = [ordered]@{
    source_sha = $env:GITHUB_SHA
    mod_version = $manifest.mod_version
    installer_sha256 = $manifest.sha256
    install = 'NOT RUN'
    window_startup = 'NOT RUN'
    save_compatibility = 'NOT RUN'
    game_acceptance = 'NOT RUN'
}

function Get-Sha256([string] $Path) {
    return (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()
}

function Start-CandidateProcess([string] $Path, [string] $WorkingDirectory, [string] $Arguments = '') {
    $start = [Diagnostics.ProcessStartInfo]::new($Path)
    $start.WorkingDirectory = $WorkingDirectory
    $start.Arguments = $Arguments
    $start.UseShellExecute = $false
    $start.CreateNoWindow = $true
    return [Diagnostics.Process]::Start($start)
}

$installer = $null
$client = $null
try {
    if ($manifest.source_sha -cne $env:GITHUB_SHA -or $manifest.target -cne 'x86_64-pc-windows-msvc' -or
        $manifest.sha256 -cnotmatch '^[a-f0-9]{64}$' -or $manifest.app_sha256 -cnotmatch '^[a-f0-9]{64}$' -or
        $manifest.installer -cnotmatch '^[A-Za-z0-9 ._-]+-setup\.exe$' -or
        $manifest.app_executable -cne 'oreki-client.exe') {
        throw '下载的安装包清单与当前候选不一致'
    }
    $setup = Get-Item -LiteralPath (Join-Path $CandidateDirectory $manifest.installer)
    if ($setup.Length -ne $manifest.bytes -or (Get-Sha256 $setup.FullName) -cne $manifest.sha256) {
        throw '下载的安装包与审核清单字节不符'
    }
    $installed = Join-Path $env:RUNNER_TEMP ('oreki-installed-' + [guid]::NewGuid().ToString('N'))
    if (Test-Path -LiteralPath $installed) { throw '安装目录不是全新目录' }
    # NSIS 的 /D 必须位于最后，路径不带引号。
    $receipt.install = 'FAIL'
    $installer = Start-CandidateProcess $setup.FullName $setup.DirectoryName "/S /D=$installed"
    if (-not $installer.WaitForExit(120000)) { throw '静默安装超时' }
    $receipt.installer_exit_code = $installer.ExitCode
    if ($installer.ExitCode -ne 0) { throw "静默安装失败：$($installer.ExitCode)" }
    $exe = Get-Item -LiteralPath (Join-Path $installed $manifest.app_executable)
    $receipt.installed_app_sha256 = Get-Sha256 $exe.FullName
    $receipt.installed_app_version = $exe.VersionInfo.ProductVersion
    if ($receipt.installed_app_sha256 -cne $manifest.app_sha256) {
        throw '实际安装的客户端字节与构建不一致'
    }
    if ($receipt.installed_app_version -cne $manifest.mod_version) {
        throw '实际安装的客户端版本与统一版本源不一致'
    }
    $receipt.install = 'PASS'

    $receipt.window_startup = 'FAIL'
    $client = Start-CandidateProcess $exe.FullName $installed
    $deadline = [Diagnostics.Stopwatch]::StartNew()
    while ($deadline.Elapsed.TotalSeconds -lt 30) {
        if ($client.HasExited) { throw "客户端提前退出：$($client.ExitCode)" }
        $client.Refresh()
        if ($client.MainWindowHandle -ne [IntPtr]::Zero -and $client.MainWindowTitle -ceq 'AD Oreki Edition') {
            $receipt.window_startup = 'PASS'
            $receipt.window_title = $client.MainWindowTitle
            break
        }
        Start-Sleep -Milliseconds 500
    }
    if ($receipt.window_startup -ne 'PASS') { throw '未观察到实际客户端主窗口' }
    Write-Output 'Windows 安装与窗口启动通过；游戏和存档验收未运行。'
} catch {
    $receipt.failure = $_.Exception.Message
    throw
} finally {
    try {
        foreach ($owned in @($client, $installer)) {
            if ($null -ne $owned -and -not $owned.HasExited) {
                if (-not $owned.CloseMainWindow() -or -not $owned.WaitForExit(5000)) {
                    if (-not $owned.HasExited) { $owned.Kill($true) }
                }
            }
        }
    } finally {
        $receipt | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $ReceiptDirectory 'windows-install.json') -Encoding utf8NoBOM
    }
}
