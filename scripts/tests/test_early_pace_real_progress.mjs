import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { aggregateAutomation } from "../../scripts/gen_tutorial_module.mjs";
import Decimal from "../../modules/break_infinity.js";
import { preBreakInfinityReward } from "../../src/core/oreki-pre-break-reward.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = relative => fs.readFileSync(path.join(ROOT, relative), "utf8");

test("首次 Break 前按真实无限次数增长 IP，不直接补资源", () => {
  const game = read("src/game.js");
  assert.match(game, /let ip = player\.break[\s\S]*?: preBreakInfinityReward\(div, player,/);
  assert.doesNotMatch(game, /firstInfinityDimensionBoostActive/);
  assert.doesNotMatch(game, /ip\.max\(DC\.E8\)/);
});

const firstRun = { bootstrapRun: true, inChallenge: false, doomed: false };
const progress = (infinities, realities = 0, eternities = 0) => ({
  infinities: new Decimal(infinities), realities, eternities: new Decimal(eternities),
});

test("普通首轮保留首次和第二次无限收益，只随真实已结算次数增长", () => {
  assert.equal(preBreakInfinityReward(30, progress(0), firstRun).floor().toString(), "10");
  assert.equal(preBreakInfinityReward(30, progress(1), firstRun).floor().toString(), "10");
  assert.equal(preBreakInfinityReward(30, progress(2), firstRun).toString(), "16");
  assert.equal(preBreakInfinityReward(30, progress(14), firstRun).toString(), "5488");
});

test("挑战、毁灭、后续永恒或现实保留上一版基础收益", () => {
  for (const [player, context] of [
    [progress(14), { ...firstRun, inChallenge: true }],
    [progress(14), { ...firstRun, doomed: true }],
    [progress(14), { ...firstRun, bootstrapRun: false }],
    [progress(14, 0, 1), firstRun],
    [progress(14, 1, 0), firstRun],
  ]) {
    assert.equal(preBreakInfinityReward(30, player, context).toString(), "15");
  }
});

test("结算预览使用游戏大数，不改变玩家已结算次数", () => {
  const player = progress("1e10000");
  const value = preBreakInfinityReward(30, player, firstRun);
  assert.equal(value.exponent, 30000);
  assert.equal(value.mantissa, 2);
  assert.equal(player.infinities.exponent, 10000);
});

test("间隔升级只按真实 IP 余额购买", () => {
  const gate = read("src/core/oreki-break-infinity-gate.js");
  assert.match(gate, /bc\.upgradeInterval\(false\)/);
  assert.doesNotMatch(gate, /Currency\.infinityPoints\.add\(/);
  assert.doesNotMatch(gate, /grantedThisSession/);
});

test("教程不再宣称自动补足 IP", () => {
  const tutorialText = read("src/core/oreki-tutorial-data.json");
  const tutorial = JSON.parse(tutorialText);
  const appendix = tutorial.appendices.find(item => item.id === "apx_automation");
  const appendixBody = aggregateAutomation(tutorial.chapters);

  assert.ok(appendix, "自动化总览附录必须存在");
  assert.equal(appendix.auto, "automation", "总览正文必须由各章 automation 字段生成");
  assert.equal(Object.hasOwn(appendix, "body"), false, "总览正文不得写回源 JSON");
  assert.doesNotMatch(tutorialText, /本作会直接把余额补到 32767/);
  assert.doesNotMatch(tutorialText, /由本作单独补足/);
  assert.doesNotMatch(appendixBody, /单次坍缩收益兜到 1e8/);
  assert.match(appendixBody, /真实大坍缩条件/);
  assert.match(appendixBody, /不会直接补发无限次数或无限点数/);
  assert.match(tutorialText, /第一次普通路线打破无限前[\s\S]{0,60}随真实完成的无限次数增长/);
});

