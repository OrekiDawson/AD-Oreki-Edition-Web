// Fail closed if a future edit makes Web production use moving source or bypass tested CI.
// The protected Pages repository independently verifies the exact CI run before deployment.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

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
assert.match(deploy, /needs: gate/);
assert.match(deploy, /environment: web-production/);
assert.match(deploy, /scripts\/check_web_release_acceptance\.sh/);
assert.match(deploy, /actions\/create-github-app-token@/);
assert.match(deploy, /approved-web-deployment/);
assert.match(deploy, /\.display_title == \$title/);
assert.match(deploy, /\.request_id == \$request/);
assert.match(deploy, /\.cd_status == "PASS"/);
assert.match(deploy, /web_ci_run_id/);
assert.doesNotMatch(deploy, /per_page=1\b|PAGES_DEPLOY_TOKEN/);
assert.doesNotMatch(deploy, /git -C pages-site push|rsync -a --delete .*pages-site/);
console.log("PASS: Web production dispatch reuses exact source CI and cannot directly push Pages main");
