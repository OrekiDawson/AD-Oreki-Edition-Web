import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

test("终局公式外层对数底数错误必须被拒绝", () => {
  const data = JSON.parse(fs.readFileSync("src/core/oreki-tutorial-data.json", "utf8"));
  const chapter = data.chapters.find(item => item.stageKey === "doomed");
  const criterion = chapter.numbers.find(item => item.label === "终局判据");
  const original = "(log10(log10(";
  assert.equal(criterion.value.split(original).length, 2, "夹具必须恰好包含一次原版双层对数");
  criterion.value = criterion.value.replace(original, "(log2(log10(");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "教程终局公式测试-"));
  try {
    const fixture = path.join(dir, "变异公式.json");
    fs.writeFileSync(fixture, JSON.stringify(data));
    const result = spawnSync(process.execPath, ["scripts/validate_tutorial.mjs", fixture], { encoding: "utf8" });
    assert.equal(result.status, 1, result.stderr || result.stdout);
    assert.match(result.stdout, /FAIL.*7 终局.*终局公式或目标错误/u);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("教程公式保留函数标识和运算顺序", () => {
  const data = JSON.parse(fs.readFileSync("src/core/oreki-tutorial-data.json", "utf8"));
  const entries = data.chapters.flatMap(chapter => chapter.numbers ?? []);
  const value = label => {
    const found = entries.filter(entry => entry.label === label);
    assert.equal(found.length, 1, label);
    return found[0].value;
  };
  assert.ok(value("未打破无限时的单次坍缩收益").includes("设 N 为当前无限次数"));
  assert.ok(value("未打破无限时的单次坍缩收益").includes("max(308/30,N+1)"));
  assert.ok(value("复制器倍率公式").includes("设 R 为复制器数量"));
  assert.ok(value("复制器倍率公式").includes("log2(max(R,1))²"));
  assert.ok(value("打破无限后的单次坍缩收益").includes("设 A 为本次无限最高反物质"));
  assert.ok(value("终局判据").includes("设 A 为佩勒累计反物质"));
  assert.ok(value("献祭倍率公式").includes("max(1, (log10(A)/10)/max(log10(max(S,1))/10,1))²"));
  assert.ok(value("打破无限后的单次坍缩收益").includes("10^(log10(A)/30−0.75)"));
  assert.ok(value("首次永恒永恒点数收益").includes("5^(log10(1.7976931348623157e308)/30−0.7)"));
  assert.ok(value("遗物收益公式").includes("((log10(A+2)+log10(I+2)+log10(E+2))/1.64)^7.5"));
  assert.ok(value("终局判据").includes("(log10(log10(A+1)+1)−8.7)/(log10(9e15)−8.7)"));
  assert.doesNotMatch(JSON.stringify(data), /以\s*10\s*为底的对数\s*\(/u);
  const progress = exponent => Math.max((Math.log10(exponent + 1) - 8.7) / (Math.log10(9e15) - 8.7), 0);
  assert.equal(progress(1000), 0);
  assert.ok(progress(8.9e15) < 1);
  assert.equal(progress(9e15), 1);
  assert.ok(Math.abs(5 ** (Math.log10(1.7976931348623157e308) / 30 - 0.7) - 4.9e6) < 1e5);
});

test("终局公式变量含义错误必须被拒绝", () => {
  const data = JSON.parse(fs.readFileSync("src/core/oreki-tutorial-data.json", "utf8"));
  const chapter = data.chapters.find(item => item.stageKey === "doomed");
  const criterion = chapter.numbers.find(item => item.label === "终局判据");
  const original = "设 A 为佩勒累计反物质";
  assert.equal(criterion.value.split(original).length, 2);
  criterion.value = criterion.value.replace(original, "设 A 为当前反物质");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "教程变量测试-"));
  try {
    const fixture = path.join(dir, "变异公式.json");
    fs.writeFileSync(fixture, JSON.stringify(data));
    const result = spawnSync(process.execPath, ["scripts/validate_tutorial.mjs", fixture], { encoding: "utf8" });
    assert.equal(result.status, 1, result.stderr || result.stdout);
    assert.match(result.stdout, /FAIL.*7 终局.*A 定义错误/u);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("跨端教程终局数值标注平台", () => {
  const data = JSON.parse(fs.readFileSync("src/core/oreki-tutorial-data.json", "utf8"));
  const doomed = data.chapters.find(chapter => chapter.stageKey === "doomed");
  const appendices = data.appendices.filter(item => ["apx_blockers", "apx_changes"].includes(item.id));
  const strings = [];
  function collect(value) {
    if (typeof value === "string") strings.push(value);
    else if (Array.isArray(value)) value.forEach(collect);
    else if (value && typeof value === "object") Object.values(value).forEach(collect);
  }
  collect(doomed);
  appendices.forEach(collect);
  const goals = strings.filter(value => value.includes("9e15"));
  assert.equal(goals.length, 8, "应覆盖章节数值、完成表和两处附录");
  const assertPlatformTargets = relevant => {
    assert.match(relevant, /Web(?:(?!Android)[^\n])*(?:^|[^\d.])1e9e15(?!\d|\.\d)/u);
    assert.match(relevant, /Android[^。\n]*待确认/u);
  };
  for (const value of goals) {
    const relevant = value.split("\n").find(line => line.includes("9e15")) ?? value;
    assertPlatformTargets(relevant);
  }
  assert.throws(() => assertPlatformTargets(
    "当前 Android：累计反物质达到 1e9e15；Web 当前构建的终局门槛待确认"
  ), assert.AssertionError);
  assert.throws(() => assertPlatformTargets(
    "当前 Web：累计反物质达到 1e9e150；Android 当前构建的终局门槛待确认"
  ), assert.AssertionError);
  assert.throws(() => assertPlatformTargets(
    "当前 Web：累计反物质达到 1e9e15.1；Android 当前构建的终局门槛待确认"
  ), assert.AssertionError);
  assert.doesNotMatch(JSON.stringify(data), /10\^\(9e15\)/u);
});

test("终局目标校验拒绝指数追加数字或小数", () => {
  const original = JSON.parse(fs.readFileSync("src/core/oreki-tutorial-data.json", "utf8"));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "教程目标边界测试-"));
  try {
    for (const wrong of ["1e9e150", "1e9e15.1"]) {
      for (const field of ["step", "criterion", "done", "row"]) {
        const data = structuredClone(original);
        const chapter = data.chapters.find(item => item.stageKey === "doomed");
        const entry = field === "step" ? chapter.steps.find(item => item.text.includes("1e9e15"))
          : field === "criterion" ? chapter.numbers.find(item => item.label === "终局判据")
          : field === "row" ? chapter.table.rows.find(item => item[0] === "终局") : chapter;
        const key = field === "step" ? "text" : field === "criterion" ? "value" : field === "row" ? 1 : "done";
        assert.ok(entry[key].includes("1e9e15"), field);
        entry[key] = entry[key].replace("1e9e15", wrong);
        const fixture = path.join(dir, "变异.json");
        fs.writeFileSync(fixture, JSON.stringify(data));
        const result = spawnSync(process.execPath, ["scripts/validate_tutorial.mjs", fixture], { encoding: "utf8" });
        assert.equal(result.status, 1, field + " " + wrong + ": " + result.stdout + result.stderr);
        assert.match(result.stdout, /FAIL.*7 终局/u);
      }
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("终局表格非文本单元格必须被拒绝", () => {
  const data = JSON.parse(fs.readFileSync("src/core/oreki-tutorial-data.json", "utf8"));
  const row = data.chapters.find(item => item.stageKey === "doomed").table.rows.find(item => item[0] === "终局");
  assert.equal(typeof row[1], "string");
  row[1] = [row[1]];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "教程目标类型测试-"));
  try {
    const fixture = path.join(dir, "终局表格非文本单元格.json");
    fs.writeFileSync(fixture, JSON.stringify(data));
    const result = spawnSync(process.execPath, ["scripts/validate_tutorial.mjs", fixture], { encoding: "utf8" });
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stdout, /FAIL.*7 终局.*完成条件或表格目标错误/u);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
