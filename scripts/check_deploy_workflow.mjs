// Fail closed if a future edit makes Web production use moving source or bypass tested CI.
// The protected Pages repository independently verifies the exact CI run before deployment.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const deploy = readFileSync(new URL("../.github/workflows/deploy.yml", import.meta.url), "utf8");
assert.match(deploy, /approved_sha:/);
assert.match(deploy, /workflow_run:\s+workflows: \[Web 持续集成\]\s+branches: \[main\]/);
assert.match(deploy, /github\.event\.workflow_run\.event == 'push'/);
assert.match(deploy, /ref: \$\{\{ github\.event\.workflow_run\.head_sha \|\| inputs\.approved_sha \}\}/);
assert.match(deploy, /git rev-parse HEAD/);
assert.match(deploy, /branches\/main/);
assert.match(deploy, /actions\/workflows\/ci\.yml\/runs\?head_sha=/);
assert.match(deploy, /event=push/);
assert.match(deploy, /Node checks/);
assert.match(deploy, /Mobile Chromium smoke/);
assert.match(deploy, /^      ready: \$\{\{ steps\.acceptance\.outputs\.ready \}\}$/m);
assert.match(deploy, /^  dispatch:\n    name: [^\n]+\n    needs: gate\n    if: needs\.gate\.outputs\.ready == 'true'$/m);
assert.match(deploy, /environment: web-production/);
assert.match(deploy, /^        id: acceptance\n        run: bash scripts\/check_web_release_acceptance\.sh$/m);
assert.match(deploy, /actions\/create-github-app-token@/);
assert.match(deploy, /approved-web-deployment/);
assert.match(deploy, /\.display_title == \$title/);
assert.match(deploy, /\.request_id == \$request/);
assert.match(deploy, /\.cd_status == "PASS"/);
assert.match(deploy, /web_ci_run_id/);
assert.doesNotMatch(deploy, /per_page=1\b|PAGES_DEPLOY_TOKEN/);
assert.doesNotMatch(deploy, /git -C pages-site push|rsync -a --delete .*pages-site/);

const workspace = mkdtempSync(join(tmpdir(), "web-release-gate-"));
try {
  const output = join(workspace, "output");
  const summary = join(workspace, "summary");
  const acceptance = fileURLToPath(new URL("./check_web_release_acceptance.sh", import.meta.url));
  const result = spawnSync("bash", [acceptance], {
    cwd: workspace,
    env: { ...process.env, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary },
    encoding: "utf8",
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(output, "utf8"), "ready=false\n");
  assert.match(readFileSync(summary, "utf8"), /CD BLOCKED/);
} finally {
  rmSync(workspace, { recursive: true });
}

console.log("PASS: Web production dispatch reuses exact source CI and cannot directly push Pages main");
