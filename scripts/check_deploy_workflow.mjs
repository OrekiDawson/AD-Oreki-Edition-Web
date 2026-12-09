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
assert.match(deploy, /jq -er -f scripts\/web_ci_release_scope\.jq/);
assert.match(deploy, /if \[\[ "\$scope" == non-web \]\]; then[\s\S]*?exit 0[\s\S]*?fi/);
assert.match(deploy, /^      ready: \$\{\{ steps\.acceptance\.outputs\.ready \}\}$/m);
assert.match(deploy, /^  dispatch:\n    name: [^\n]+\n    needs: gate\n    if: needs\.gate\.outputs\.ready == 'true'$/m);
assert.match(deploy, /environment: web-production/);
assert.match(deploy, /^        id: acceptance\n        if: steps\.ci\.outputs\.sha != ''\n        run: bash scripts\/check_web_release_acceptance\.sh$/m);
assert.match(deploy, /actions\/create-github-app-token@/);
assert.match(deploy, /approved-web-deployment/);
assert.match(deploy, /\.display_title == \$title/);
assert.match(deploy, /\.request_id == \$request/);
assert.match(deploy, /\.cd_status == "PASS"/);
assert.match(deploy, /web_ci_run_id/);
assert.doesNotMatch(deploy, /per_page=1\b|PAGES_DEPLOY_TOKEN/);
assert.doesNotMatch(deploy, /git -C pages-site push|rsync -a --delete .*pages-site/);

const releaseScope = fileURLToPath(new URL("./web_ci_release_scope.jq", import.meta.url));
const ciScopeFixture = ({ node = "success", browser = "success", nonWebMarker = "skipped" } = {}) => ({
  jobs: [
    { name: "Node checks", conclusion: node,
      steps: [{ name: "变更与 Web 游戏无关，无需 Web 发布", conclusion: nonWebMarker }] },
    { name: "Mobile Chromium smoke", conclusion: browser },
  ],
});
const classifyRelease = (payload) => {
  const result = spawnSync("jq", ["-er", "-f", releaseScope], {
    input: JSON.stringify(payload), encoding: "utf8",
  });
  assert.ifError(result.error);
  return result;
};
assert.equal(classifyRelease(ciScopeFixture()).stdout.trim(), "web");
assert.equal(classifyRelease(ciScopeFixture({ browser: "skipped", nonWebMarker: "success" })).stdout.trim(), "non-web");
for (const candidate of [ciScopeFixture({ browser: "skipped" }), ciScopeFixture({ browser: "failure" }),
  ciScopeFixture({ node: "failure", browser: "skipped", nonWebMarker: "success" }),
  ciScopeFixture({ nonWebMarker: "success" }), { jobs: [ciScopeFixture().jobs[0]] }]) {
  assert.notEqual(classifyRelease(candidate).status, 0);
}

const workspace = mkdtempSync(join(tmpdir(), "web-release-gate-"));
try {
  const output = join(workspace, "output");
  const summary = join(workspace, "summary");
  const acceptance = fileURLToPath(new URL("./check_web_release_acceptance.sh", import.meta.url));
  const checkReceipt = () => {
    rmSync(output, { force: true });
    const result = spawnSync("bash", [acceptance], {
      cwd: workspace,
      env: { ...process.env, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary },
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

  mkdirSync(join(workspace, ".github"));
  git("init", "-q");
  git("commit", "-qm", "Before test", "--allow-empty");
  const before = git("rev-parse", "HEAD");
  writeFileSync(join(workspace, "index.html"), "<!doctype html>");
  writeFileSync(join(workspace, "VERSION"), "1.2.3\n");
  git("add", "index.html", "VERSION");
  git("commit", "-qm", "Tested content");
  const tested = git("rev-parse", "HEAD");
  const other = git("commit-tree", "HEAD^{tree}", "-p", before, "-m", "Unmerged candidate");
  git("commit", "-qm", "Publish metadata only", "--allow-empty");

  const gates = Object.fromEntries(["gameplayLegality", "pacing", "endgame", "postEndgame", "saveCompatibility"]
    .map(gate => [gate, { status: "PASS", evidence: "https://example.invalid/test" }]));
  const writeReceipt = (sha, results = gates, version = "1.2.3") => writeFileSync(join(workspace, ".github/web-release.json"),
    JSON.stringify({ tested_sha: sha, mod_version: version, gates: results }));
  writeReceipt(tested);
  const valid = checkReceipt();
  assert.equal(valid.status, 0, valid.stdout + valid.stderr);
  assert.equal(readFileSync(output, "utf8"), "version=1.2.3\nready=true\n");

  writeReceipt(tested, gates, "1.2.4");
  assert.notEqual(checkReceipt().status, 0);
  assert.equal(existsSync(output), false);

  writeFileSync(join(workspace, "VERSION"), "1.2.4\n");
  git("commit", "-qam", "Change release version");
  writeReceipt(tested, gates, "1.2.4");
  const versionDrift = checkReceipt();
  assert.notEqual(versionDrift.status, 0);
  assert.match(versionDrift.stdout, /候选部署内容与五项验收所测版本不同/);
  writeFileSync(join(workspace, "VERSION"), "1.2.3\n");
  git("commit", "-qam", "Restore tested release version");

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

  // 共享核心或其构建验证工作流变更后，旧游戏验收不能覆盖新 WASM。
  writeReceipt(tested);
  for (const changedPath of ["crates/oreki-core/src/lib.rs", "scripts/prepare_tauri_assets.py", "scripts/check_mod_version.py",
    ".github/workflows/oreki-core-ci.yml"]) {
    const file = join(workspace, changedPath);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, "changed\n");
    git("add", changedPath);
    git("commit", "-qm", "Change shared core input");
    const changedCore = checkReceipt();
    assert.notEqual(changedCore.status, 0, `${changedPath} must invalidate the receipt`);
    assert.match(changedCore.stdout, /候选部署内容与五项验收所测版本不同/);
    assert.equal(existsSync(output), false);
    git("rm", "-q", changedPath);
    git("commit", "-qm", "Restore shared core input");
    const restored = checkReceipt();
    assert.equal(restored.status, 0, restored.stdout + restored.stderr);
    assert.equal(readFileSync(output, "utf8"), "version=1.2.3\nready=true\n");
  }
} finally {
  rmSync(workspace, { recursive: true });
}

console.log("PASS: Web production dispatch reuses exact source CI and cannot directly push Pages main");
