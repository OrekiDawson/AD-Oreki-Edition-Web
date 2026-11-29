// Fail closed if a future edit makes Web production use moving source or bypass tested CI.
// The protected Pages repository independently verifies the exact CI run before deployment.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
assert.match(deploy, /^        id: acceptance\n        env:\n(?:          [^\n]+\n){3}        run: bash scripts\/check_web_release_acceptance\.sh$/m);
assert.match(deploy, /if: steps\.acceptance\.outputs\.ready == 'false'\s+uses: actions\/upload-artifact@/);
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
  const deliveryReceipt = join(workspace, "web-delivery-receipt.json");
  const webSha = "a".repeat(40);
  const acceptance = fileURLToPath(new URL("./check_web_release_acceptance.sh", import.meta.url));
  const checkReceipt = () => {
    rmSync(output, { force: true });
    rmSync(deliveryReceipt, { force: true });
    const result = spawnSync("bash", [acceptance], {
      cwd: workspace,
      env: {
        ...process.env, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary, RUNNER_TEMP: workspace,
        WEB_SHA: webSha, WEB_CI_RUN_ID: "101", GITHUB_RUN_ID: "202", GITHUB_RUN_ATTEMPT: "2",
        CD_STARTED_AT: String(Math.floor(Date.now() / 1000)), GITHUB_SERVER_URL: "https://github.com",
        GITHUB_REPOSITORY: "example/web",
      },
      encoding: "utf8",
    });
    assert.ifError(result.error);
    return result;
  };
  const git = (...args) => execFileSync("git", ["-c", "user.name=CD test", "-c", "user.email=cd-test@example.invalid",
    "-c", "commit.gpgsign=false", ...args], { cwd: workspace, encoding: "utf8" }).trim();
  const missing = checkReceipt();
  assert.equal(missing.status, 0, missing.stderr);
  assert.equal(readFileSync(output, "utf8"), "ready=false\n");
  assert.match(readFileSync(summary, "utf8"), /CD BLOCKED/);
  const blocked = JSON.parse(readFileSync(deliveryReceipt, "utf8"));
  assert.equal(blocked.web_sha, webSha);
  assert.equal(blocked.web_ci_run_id, "101");
  assert.equal(blocked.web_cd_run_id, "202");
  assert.equal(blocked.web_cd_run_attempt, "2");
  assert.equal(blocked.ci_status, "PASS");
  assert.equal(blocked.cd_status, "BLOCKED");
  assert.equal(blocked.deployment_status, "NOT RUN");
  assert.equal(blocked.reason, "missing_gameplay_acceptance_receipt");
  assert.ok(Number.isInteger(blocked.elapsed_seconds) && blocked.elapsed_seconds >= 0);

  mkdirSync(join(workspace, ".github"));
  git("init", "-q");
  git("commit", "-qm", "Before test", "--allow-empty");
  const before = git("rev-parse", "HEAD");
  writeFileSync(join(workspace, "index.html"), "<!doctype html>");
  git("add", "index.html");
  git("commit", "-qm", "Tested content");
  const tested = git("rev-parse", "HEAD");
  const other = git("commit-tree", "HEAD^{tree}", "-p", before, "-m", "Unmerged candidate");
  git("commit", "-qm", "Publish metadata only", "--allow-empty");

  const gates = Object.fromEntries(["gameplayLegality", "pacing", "endgame", "postEndgame", "saveCompatibility"]
    .map(gate => [gate, { status: "PASS", evidence: "https://example.invalid/test" }]));
  const writeReceipt = (sha, results = gates) => writeFileSync(join(workspace, ".github/web-release.json"),
    JSON.stringify({ tested_sha: sha, mod_version: "1.2.3", gates: results }));
  writeReceipt(tested);
  const valid = checkReceipt();
  assert.equal(valid.status, 0, valid.stdout + valid.stderr);
  assert.equal(readFileSync(output, "utf8"), "version=1.2.3\nready=true\n");
  assert.equal(existsSync(deliveryReceipt), false);

  writeReceipt(before);
  const changed = checkReceipt();
  assert.notEqual(changed.status, 0);
  assert.match(changed.stdout, /候选部署内容与五项验收所测版本不同/);
  assert.equal(existsSync(output), false);

  writeReceipt(other);
  assert.equal(checkReceipt().status, 1);
  assert.equal(existsSync(output), false);

  writeReceipt(tested, { ...gates, pacing: { ...gates.pacing, status: "FAIL" } });
  const failedGate = checkReceipt();
  assert.notEqual(failedGate.status, 0);
  assert.match(failedGate.stdout, /五项游戏验收证据不完整/);
  assert.equal(existsSync(output), false);
} finally {
  rmSync(workspace, { recursive: true });
}

console.log("PASS: Web production dispatch reuses exact source CI and cannot directly push Pages main");
