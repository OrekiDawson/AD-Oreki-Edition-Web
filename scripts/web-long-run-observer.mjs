import { execFileSync, spawn } from "node:child_process";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";

export async function run(core) {
  const { GITHUB_SHA, GITHUB_RUN_ATTEMPT, RUNNER_TEMP, RUN_BACKEND } = process.env;
  if (execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim() !== GITHUB_SHA) {
    throw new Error("检出的源码与 Actions SHA 不一致");
  }
  const artifactModule = path.join(RUNNER_TEMP, "web-observer", "load-artifact.mjs");
  await writeFile(artifactModule, 'export { DefaultArtifactClient } from "@actions/artifact";\n');
  const { DefaultArtifactClient } = await import(pathToFileURL(artifactModule).href);
  const artifacts = new DefaultArtifactClient();
  const out = path.join(RUNNER_TEMP, "web-gameplay");
  await mkdir(out);
  const checkpointDir = path.join(out, "存档快照");
  const uploaded = new Set();

  const child = spawn("timeout", [
    "--kill-after=30s", "190m", "node", "scripts/run-r124-full-web.mjs",
    "--out", out, "--max-min", "180", "--sample-ms", "10000", "--shot-ms", "300000",
    "--confirm-sec", "120", "--hosting-backend", RUN_BACKEND,
  ], { stdio: "inherit" });
  const finished = new AbortController();
  const result = new Promise(resolve => {
    child.once("error", error => resolve({ error: error.message, code: 1 }));
    child.once("close", (code, signal) => resolve({ code, signal }));
  }).finally(() => finished.abort());

  // 元数据由运行器在序列化完成后原子发布。诊断归档失败不改变游戏结论。
  async function uploadCheckpoints() {
    const files = await readdir(checkpointDir).catch(error => {
      if (error.code !== "ENOENT") throw error;
      return [];
    });
    for (const name of files.sort()) {
      const index = name.match(/^\d+-周期检查点-(\d+)\.json$/)?.[1];
      if (!index || uploaded.has(index)) continue;
      const paths = [path.join(checkpointDir, name)];
      const save = name.replace(/\.json$/, ".txt");
      if (files.includes(save)) paths.push(path.join(checkpointDir, save));
      await artifacts.uploadArtifact(
        `web-checkpoint-${GITHUB_RUN_ATTEMPT}-${index.padStart(2, "0")}`,
        paths, checkpointDir, { retentionDays: 7 },
      );
      uploaded.add(index);
    }
  }

  while (!finished.signal.aborted) {
    await delay(5000, undefined, { signal: finished.signal }).catch(error => {
      if (error.name !== "AbortError") throw error;
    });
    if (finished.signal.aborted) break;
    try {
      await uploadCheckpoints();
    } catch (error) {
      core.warning(`运行中检查点上传失败，将保留末尾归档：${error.message}`);
      break;
    }
  }
  const outcome = await result;
  await writeFile(path.join(out, "runner-exit.json"), JSON.stringify(outcome, null, 2) + "\n");
  if (outcome.code === 124 || outcome.code === 137 || outcome.signal) {
    core.setFailed("运行器超时或被中断，游戏结果未由此判定");
  } else if (outcome.code !== 0) {
    core.setFailed(outcome.error ?? `新档运行器退出码 ${outcome.code}，详见运行报告`);
  }
}
