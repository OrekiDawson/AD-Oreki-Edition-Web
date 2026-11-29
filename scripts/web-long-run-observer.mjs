import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { recordResourceProgress } from "./web-full-run-policy.mjs";

export async function run({ core, github, context }) {
  const mode = process.env.RUN_MODE;
  const smoke = mode === "smoke";
  const out = path.join(process.env.RUNNER_TEMP, "web-gameplay");
  const publicDir = path.join(out, "public");
  await mkdir(publicDir, { recursive: true });
  const modulePath = path.join(process.env.RUNNER_TEMP, "web-observer", "load-artifact.mjs");
  await writeFile(modulePath, 'export { DefaultArtifactClient } from "@actions/artifact";\n');
  const { DefaultArtifactClient } = await import(pathToFileURL(modulePath).href);
  const artifacts = new DefaultArtifactClient();
  const identity = {
    repository: process.env.GITHUB_REPOSITORY,
    sha: process.env.GITHUB_SHA,
    runId: process.env.GITHUB_RUN_ID,
    attempt: process.env.GITHUB_RUN_ATTEMPT,
    runner: process.env.RUNNER_OS,
    mode,
  };
  const issue = { ...context.repo, issue_number: 158 };
  const marker = '<!-- web-gameplay-run:' + identity.runId + ' -->';
  const comments = await github.paginate(github.rest.issues.listComments, issue);
  let commentId = comments.find(item => item.user?.login === "github-actions[bot]" &&
    item.body?.startsWith(marker))?.id;
  let status = { ...identity, state: "STARTING" };
  async function updateComment() {
    const url = process.env.GITHUB_SERVER_URL + "/" + identity.repository + "/actions/runs/" + identity.runId;
    const body = marker + "\n[Web 新档运行](" + url + ")\n\n" +
      "```json\n" + JSON.stringify(status, null, 2) + "\n```";
    if (commentId) {
      await github.rest.issues.updateComment({ ...context.repo, comment_id: commentId, body });
    } else {
      commentId = (await github.rest.issues.createComment({ ...issue, body })).data.id;
    }
  }
  await updateComment();
  const child = spawn("node", ["scripts/run-r124-full-web.mjs", "--out", out,
    "--max-min", smoke ? "2.25" : mode === "early" ? "35.1" : "180", "--checkpoint-sec", "300",
    ...(smoke ? [] : ["--early-pacing"]),
    ...(mode === "full" ? ["--stop-on-early-fail"] : [])], { stdio: "inherit" });
  const done = new Promise(resolve => {
    child.once("error", () => resolve({ code: 1, signal: null }));
    child.once("exit", (code, signal) => resolve({ code, signal }));
  });
  let result;
  let completed = false;
  let failureReason = "长跑观测或制品归档失败";
  done.then(value => { result = value; completed = true; });
  let lastSample;
  let lastSampleAt = Date.now();
  let progress;
  let progressAt = 0;
  let progressReason = [];
  const resourcePeaks = {};
  let nextComment = Date.now() + 60_000;
  const checkpointSeconds = smoke ? 30 : 300;
  let nextCheckpoint = checkpointSeconds;
  let checkpoint = 0;
  let observedMilestones = 0;
  let observedErrors = 0;
  const record = async () => {
    const latest = await readFile(path.join(out, "live-status.json"), "utf8").catch(error => {
      if (error.code !== "ENOENT") throw error;
      return "";
    });
    if (!latest || latest === lastSample) return;
    lastSample = latest;
    lastSampleAt = Date.now();
    const sample = JSON.parse(latest);
    const fingerprint = JSON.stringify([sample.phase, sample.counts, sample.progression?.challengeCompletions,
      sample.progression?.timeStudies, sample.progression?.dilationStudies,
      sample.progression?.celestialRuns, sample.progression?.effarigStage, sample.progression?.doomed]);
    const resourceGrowth = recordResourceProgress(resourcePeaks, sample.resourceMagnitudes);
    const progressChanged = fingerprint !== progress;
    if (progressChanged || resourceGrowth.length > 0) {
      progressAt = sample.wallSeconds;
      progressReason = progressChanged ? ["progression", ...resourceGrowth] : resourceGrowth;
    }
    progress = fingerprint;
    status = { ...identity, state: "RUNNING", ...sample,
      lastProgressWallSeconds: progressAt, lastProgressReason: progressReason };
    if (sample.milestones.length > observedMilestones || sample.runtimeErrors > observedErrors) {
      observedMilestones = sample.milestones.length;
      observedErrors = sample.runtimeErrors;
      await updateComment();
      nextComment = Date.now() + 60_000;
    }
    if (sample.wallSeconds >= nextCheckpoint) {
      checkpoint += 1;
      const name = 'web-checkpoint-' + identity.attempt + "-" + String(checkpoint).padStart(2, "0");
      const file = path.join(publicDir, name + ".json");
      await writeFile(file, JSON.stringify(status, null, 2) + "\n");
      await artifacts.uploadArtifact(name, [file], publicDir, { retentionDays: 7 });
      nextCheckpoint += checkpointSeconds;
    }
  };
  try {
    while (!completed) {
      await Promise.race([done, new Promise(resolve => setTimeout(resolve, 1000))]);
      await record();
      const heartbeatTimeoutMs = lastSample ? 90_000 : 300_000;
      if (!completed && Date.now() - lastSampleAt >= heartbeatTimeoutMs) {
        failureReason = lastSample ? "采样心跳中断超过 90 秒" : "浏览器启动后五分钟内无采样";
        throw new Error(failureReason);
      }
      if (Date.now() >= nextComment) {
        await updateComment();
        nextComment = Date.now() + 60_000;
      }
    }
    const summary = JSON.parse(await readFile(path.join(out, "summary.json"), "utf8"));
    const { requiredSeconds, observedSeconds, regressions, reload } = summary.confirm;
    status = {
      ...status,
      state: summary.result,
      gates: summary.gates,
      exit: result,
      terminalEvidence: {
        gameEndWallSeconds: summary.timing.gameEndWallSeconds ?? null,
        requiredSeconds,
        observedSeconds,
        regressions,
        reloadStatus: reload?.status ?? "NOT RUN",
        reloadChecks: reload?.after ?? null,
      },
    };
    await writeFile(path.join(publicDir, "status.json"), JSON.stringify(status, null, 2) + "\n");
    await updateComment();
    const smokePassed = smoke && result.code === 2 && summary.runtimeErrors.length === 0 &&
      summary.samples >= 10 && checkpoint >= 3 && status.heartbeatMs > 0;
    const earlyPassed = mode === "early" && result.code === 0 && summary.gates?.earlyGamePacing === "PASS";
    if (!(smokePassed || earlyPassed || (mode === "full" && result.code === 0))) {
      core.setFailed("新档运行未达到所选模式的验收条件");
    }
  } catch {
    status = { ...status, state: "OBSERVER-FAIL", reason: failureReason };
    core.setFailed(status.reason);
    await writeFile(path.join(publicDir, "status.json"), JSON.stringify(status, null, 2) + "\n");
    try {
      await updateComment();
    } catch {
      core.warning("无法更新最终 Issue 状态，详见公开状态制品");
    }
  } finally {
    if (!completed) {
      child.kill("SIGTERM");
      const killTimer = setTimeout(() => child.kill("SIGKILL"), 15_000);
      await done;
      clearTimeout(killTimer);
    }
  }
}
