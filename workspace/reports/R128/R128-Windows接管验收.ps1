[CmdletBinding()]
param(
    [string]$RepoRoot = 'C:\Users\Oreki\AD-Oreki-Edition',
    [string]$EvidenceDir = '',
    [switch]$RepairWorktrees,
    [switch]$WriteManifest
)

$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSEdition -ne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7) {
    throw '必须使用 PowerShell 7+ 的 pwsh 运行；禁止使用 Windows PowerShell powershell.exe。'
}
$ExpectedRoot = 'C:\Users\Oreki\AD-Oreki-Edition'
$Repos = @(
    '.',
    '安卓端',
    '网页端',
    '中文维基',
    '网站部署',
    '屏幕观测'
)

if ([IO.Path]::GetFullPath($RepoRoot).TrimEnd('\') -ne $ExpectedRoot.TrimEnd('\')) {
    throw "目标根路径不匹配：$RepoRoot"
}
if (-not (Test-Path -LiteralPath $RepoRoot -PathType Container)) {
    throw "目标目录不存在：$RepoRoot"
}
if (-not $EvidenceDir) {
    $EvidenceDir = Join-Path $RepoRoot 'reports\R128\Windows迁移证据'
}
New-Item -ItemType Directory -Force -Path $EvidenceDir | Out-Null

$result = [ordered]@{
    schema = 1
    checked_at = (Get-Date).ToString('o')
    repo_root = $RepoRoot
    source_delete = 'FORBIDDEN_BY_THIS_SCRIPT'
    long_paths_enabled = $null
    long_paths_tested = 0
    long_paths_read = 0
    git = @()
    symlinks = $null
    casefold = $null
    manifest = $null
    toolchain = @()
    artifacts = @()
}

$longPathKey = 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem'
$longPathValue = (Get-ItemProperty -Path $longPathKey -Name LongPathsEnabled -ErrorAction SilentlyContinue).LongPathsEnabled
$result.long_paths_enabled = [int]$longPathValue -eq 1
if (-not $result.long_paths_enabled) {
    Write-Warning 'LongPathsEnabled != 1；Windows 原生长路径验收不能标记 PASS。'
}

$longPathList = Join-Path $EvidenceDir 'windows-long-paths.tsv'
$longPathFailures = @()
if (Test-Path -LiteralPath $longPathList) {
    foreach ($line in Get-Content -LiteralPath $longPathList -Encoding utf8) {
        $relative = ($line -split "`t", 2)[1]
        if (-not $relative) { continue }
        $result.long_paths_tested++
        $full = Join-Path $RepoRoot $relative
        try {
            $stream = [IO.File]::OpenRead($full)
            $stream.Dispose()
            $result.long_paths_read++
        }
        catch {
            $longPathFailures += $full
        }
    }
}

$prefix = '/home/oreki/AD-Oreki-Edition'
$replacement = 'C:/Users/Oreki/AD-Oreki-Edition'

foreach ($relative in $Repos) {
    $repo = Join-Path $RepoRoot $relative
    if (-not (Test-Path -LiteralPath $repo -PathType Container)) {
        throw "仓库目录不存在：$repo"
    }
    Push-Location -LiteralPath $repo
    try {
        $state = [ordered]@{
            path = $repo
            head = (& git rev-parse HEAD 2>&1 | Out-String).Trim()
            branch = (& git branch --show-current 2>&1 | Out-String).Trim()
            status = @(& git status --porcelain 2>&1)
            stashes = @(& git stash list 2>&1)
            worktrees = @(& git worktree list --porcelain 2>&1)
        }
        $result.git += [pscustomobject]$state
    }
    finally {
        Pop-Location
    }
}

$gitPointers = Get-ChildItem -LiteralPath $RepoRoot -Recurse -Force -Filter '.git' -File |
    Where-Object { $_.FullName -notmatch '\\__case_test\\' }
$badPointers = foreach ($pointer in $gitPointers) {
    $first = Get-Content -LiteralPath $pointer.FullName -TotalCount 1
    if ($first -match '^gitdir:\s*(.+)$' -and $Matches[1].StartsWith($prefix)) {
        [pscustomobject]@{ path = $pointer.FullName; old = $Matches[1]; new = $Matches[1].Replace($prefix, $replacement) }
    }
}
$backPointers = Get-ChildItem -LiteralPath $RepoRoot -Recurse -Force -Filter 'gitdir' -File |
    Where-Object { $_.FullName -match '\\\.git\\worktrees\\[^\\]+\\gitdir$' }
$badBackPointers = foreach ($pointer in $backPointers) {
    $first = Get-Content -LiteralPath $pointer.FullName -TotalCount 1
    if ($first.StartsWith($prefix)) {
        [pscustomobject]@{ path = $pointer.FullName; old = $first; new = $first.Replace($prefix, $replacement) }
    }
}

$pointerReport = [pscustomobject]@{
    git_files_checked = @($gitPointers).Count
    back_pointers_checked = @($backPointers).Count
    linux_absolute_git_files = @($badPointers).Count
    linux_absolute_back_pointers = @($badBackPointers).Count
    changes = @($badPointers) + @($badBackPointers)
}
$pointerReport | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 (Join-Path $EvidenceDir 'git-pointer-check.json')

if ($RepairWorktrees) {
    if (@($badPointers).Count -eq 0 -and @($badBackPointers).Count -eq 0) {
        Write-Host 'worktree 指针无需修复。'
    }
    else {
        foreach ($item in @($badPointers) + @($badBackPointers)) {
            [IO.File]::WriteAllText($item.path, $item.new + [Environment]::NewLine, [Text.UTF8Encoding]::new($false))
        }
        foreach ($relative in @('.', '安卓端', '网页端', '网站部署', '屏幕观测')) {
            Push-Location -LiteralPath (Join-Path $RepoRoot $relative)
            try { & git worktree repair 2>&1 | ForEach-Object { Write-Host $_ } }
            finally { Pop-Location }
        }
        Push-Location -LiteralPath (Join-Path $RepoRoot '工作树\root\wiki-r121-01')
        try { & git worktree repair 2>&1 | ForEach-Object { Write-Host $_ } }
        finally { Pop-Location }
        $gitPointers = Get-ChildItem -LiteralPath $RepoRoot -Recurse -Force -Filter '.git' -File |
            Where-Object { $_.FullName -notmatch '\\__case_test\\' }
        $badPointers = foreach ($pointer in $gitPointers) {
            $first = Get-Content -LiteralPath $pointer.FullName -TotalCount 1
            if ($first -match '^gitdir:\s*(.+)$' -and $Matches[1].StartsWith($prefix)) {
                [pscustomobject]@{ path = $pointer.FullName; old = $Matches[1] }
            }
        }
        $backPointers = Get-ChildItem -LiteralPath $RepoRoot -Recurse -Force -Filter 'gitdir' -File |
            Where-Object { $_.FullName -match '\\\.git\\worktrees\\[^\\]+\\gitdir$' }
        $badBackPointers = foreach ($pointer in $backPointers) {
            $first = Get-Content -LiteralPath $pointer.FullName -TotalCount 1
            if ($first.StartsWith($prefix)) {
                [pscustomobject]@{ path = $pointer.FullName; old = $first }
            }
        }
    }
}

$links = Get-ChildItem -LiteralPath $RepoRoot -Recurse -Force |
    Where-Object { $_.LinkType -in @('SymbolicLink', 'Junction') -and $_.FullName -notmatch '\\__case_test\\' }
$linkRows = foreach ($link in $links) {
    [pscustomobject]@{
        path = $link.FullName.Substring($RepoRoot.Length).TrimStart('\')
        type = $link.LinkType
        target = $link.Target
        exists = Test-Path -LiteralPath $link.FullName
    }
}
$linkRows | ConvertTo-Json -Depth 3 | Set-Content -Encoding utf8 (Join-Path $EvidenceDir 'target-symlinks.json')
$result.symlinks = [pscustomobject]@{
    total = @($linkRows).Count
    broken = @($linkRows | Where-Object { -not $_.exists }).Count
}

$groups = @{}
Get-ChildItem -LiteralPath $RepoRoot -Recurse -Force |
    Where-Object { $_.FullName -notmatch '\\__case_test(\\|$)' } |
    ForEach-Object {
        $rel = $_.FullName.Substring($RepoRoot.Length).TrimStart('\')
        $key = $rel.ToUpperInvariant()
        if (-not $groups.ContainsKey($key)) { $groups[$key] = [Collections.Generic.List[string]]::new() }
        $groups[$key].Add($rel)
    }
$caseGroups = @($groups.Values | Where-Object { $_.Count -gt 1 })
$casePathCount = if ($caseGroups.Count -eq 0) {
    0
}
else {
    ($caseGroups | ForEach-Object { $_.Count } | Measure-Object -Sum).Sum
}
$result.casefold = [pscustomobject]@{
    group_count = $caseGroups.Count
    path_count = $casePathCount
    expected_group_count = 180
    expected_path_count = 381
}
$caseGroups | ConvertTo-Json -Depth 3 | Set-Content -Encoding utf8 (Join-Path $EvidenceDir 'target-casefold-groups.json')

if ($WriteManifest) {
    $manifestPath = Join-Path $EvidenceDir 'target-sha256.txt'
    $rows = Get-ChildItem -LiteralPath $RepoRoot -Recurse -Force -File |
        Where-Object { $_.FullName -notmatch '\\__case_test\\' -and $_.FullName -notmatch '\\reports\\R128\\Windows迁移证据\\' } |
        Sort-Object FullName |
        ForEach-Object {
            $rel = $_.FullName.Substring($RepoRoot.Length).TrimStart('\').Replace('\', '/')
            $hash = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
            "$hash  ./$rel"
        }
    $rows | Set-Content -Encoding utf8 $manifestPath
    $result.manifest = [pscustomobject]@{
        path = $manifestPath
        count = $rows.Count
        sha256 = (Get-FileHash -LiteralPath $manifestPath -Algorithm SHA256).Hash.ToLowerInvariant()
        source_match = $null
    }
    $sourceManifest = Join-Path $EvidenceDir 'source-final-sha256.txt'
    if (Test-Path -LiteralPath $sourceManifest) {
        $sourceLines = Get-Content -LiteralPath $sourceManifest -Encoding utf8
        $targetLines = Get-Content -LiteralPath $manifestPath -Encoding utf8
        $result.manifest.source_match = $null -eq (Compare-Object $sourceLines $targetLines)
    }
}

$checks = [ordered]@{
    git = 'git'
    jdk = 'java'
    javac = 'javac'
    gradle = 'gradle'
    adb = 'adb'
    node = 'node'
    npm = 'npm'
    pnpm = 'pnpm'
    jadx = 'jadx'
    rea = 'rea'
    codex = 'codex'
    twinny = 'twinny'
    rustdesk = 'rustdesk'
}
foreach ($entry in $checks.GetEnumerator()) {
    $cmd = Get-Command $entry.Value -ErrorAction SilentlyContinue
    $result.toolchain += [pscustomobject]@{
        name = $entry.Key
        command = $entry.Value
        path = if ($cmd) { $cmd.Source } else { $null }
        present = [bool]$cmd
    }
}

$downloadDir = 'C:\Users\Oreki\Downloads\R128-toolchain-2026-11-25'
$sumFile = Join-Path $downloadDir 'SHA256SUMS.txt'
if (Test-Path -LiteralPath $sumFile) {
    Push-Location -LiteralPath $downloadDir
    try {
        $verify = & sha256sum -c SHA256SUMS.txt 2>&1
        $result.artifacts += [pscustomobject]@{
            directory = $downloadDir
            sha256sums_verified = ($LASTEXITCODE -eq 0)
            output = @($verify)
        }
    }
    finally { Pop-Location }
}

$jsonPath = Join-Path $EvidenceDir 'windows-native-acceptance.json'
$result | ConvertTo-Json -Depth 8 | Set-Content -Encoding utf8 $jsonPath

$failures = @()
if (-not $result.long_paths_enabled) { $failures += 'LongPathsEnabled != 1' }
if ($result.long_paths_tested -ne 13 -or $result.long_paths_read -ne 13) { $failures += "长路径原生读取 $($result.long_paths_read)/13" }
if ($WriteManifest -and $result.manifest.source_match -ne $true) { $failures += '源/目标 SHA-256 manifest 不一致或源 manifest 缺失' }
if (@($badPointers).Count -ne 0 -or @($badBackPointers).Count -ne 0) { $failures += 'worktree 指针仍含 Linux 绝对路径（未修复或 dry-run）' }
if ($result.symlinks.broken -gt 0) { $failures += "断链 $($result.symlinks.broken) 个（须核对是否属于已保留旧路径）" }
if ($result.casefold.group_count -ne 180 -or $result.casefold.path_count -ne 381) { $failures += '大小写组数量不符合预期' }

Write-Host "Windows 接管证据：$jsonPath"
if ($failures.Count) {
    $failures | ForEach-Object { Write-Warning $_ }
    exit 2
}
Write-Host 'Windows NATIVE_ACCEPTANCE: PASS'
