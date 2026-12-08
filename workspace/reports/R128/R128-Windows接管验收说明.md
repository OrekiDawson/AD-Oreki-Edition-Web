# R128 Windows 接管验收脚本说明

脚本：`R128-Windows接管验收.ps1`

默认纯检查；只有显式传入 `-RepairWorktrees` 才改写 11 个 `.git` 指针和对应 `gitdir` 反向指针。脚本不执行 `reset`、`clean`、`rebase`、强推或源目录删除。

必须在 Windows 原生 PowerShell 7 的 `pwsh` 中运行。Windows 下所有 PowerShell 命令统一使用 `pwsh`，禁止使用 `powershell.exe`：

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File .\R128-Windows接管验收.ps1 -WriteManifest
```

核对证据后再执行工作树修复：

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File .\R128-Windows接管验收.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File .\R128-Windows接管验收.ps1 -RepairWorktrees -WriteManifest
```

脚本输出到 `reports\R128\Windows迁移证据`，包括六仓 Git 状态、工作树指针检查、符号链接、180 个大小写组、目标 SHA-256 清单、工具命令发现情况和下载资产校验。

退出码：

- `0`：脚本规定的检查全部 PASS。
- `2`：存在长路径、工作树指针、断链或大小写数量阻断。

脚本的 PASS 只证明其覆盖项；最终删除源目录还需要主报告中的全部门禁，并由 Linux 原生会话执行。
