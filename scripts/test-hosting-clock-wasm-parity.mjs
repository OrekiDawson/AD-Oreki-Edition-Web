import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const sourcePath = fileURLToPath(new URL("../src/core/oreki-smart-executor.js", import.meta.url));
const wasmPath = fileURLToPath(new URL(
  "../crates/oreki-core/target/wasm32-unknown-unknown/release/oreki_core.wasm", import.meta.url,
));
const { instance } = await WebAssembly.instantiate(readFileSync(wasmPath));
const wasm = instance.exports;
const clock = wasm.oreki_hosting_clock_new();
const otherClock = wasm.oreki_hosting_clock_new();
const sandbox = {
  performance: { now: () => 0 },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  console, Date, Math, Object, Array, Number, String, JSON, parseInt, parseFloat, isNaN,
  setTimeout, clearTimeout,
  player: { realities: 0, auto: { autobuyersOn: true } },
  OrekiSmartStrategy: { drives: () => true, tick: () => {}, evaluate: () => null },
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
const source = readFileSync(sourcePath, "utf8")
  .replace(/^import\s.*?;\s*$/gm, "")
  .replace(/export const OrekiSmartExecutor =/, "const OrekiSmartExecutor =")
  .concat("\nglobalThis.__EXEC__ = OrekiSmartExecutor;\n");
vm.runInContext(source, sandbox, { filename: "oreki-smart-executor.js" });
const executor = sandbox.__EXEC__;

// 包含零时刻、边界、周期变化、关闭/重开、长空档和回拨；不替代实际游戏验收。
const steps = [
  { now: 0, enabled: true, interval: 10, global: false },
  { now: 1, global: false },
  { now: 9_999 },
  { now: 10_000 },
  { now: 20_000, enabled: false, global: false },
  { now: 20_000, enabled: true },
  { now: 20_999, interval: 1, global: false },
  { now: 21_000 },
  { now: 80_999, interval: 60, global: false },
  { now: 81_000 },
  { now: 100, global: false },
  { now: 999_999 },
];

let enabled = true;
let interval = 10;
let previousSequence = 0;
try {
  for (const [index, step] of steps.entries()) {
    if (step.enabled !== undefined) {
      enabled = step.enabled;
      executor.setEnabled(enabled);
    }
    if (step.interval !== undefined) {
      interval = step.interval;
      executor.setIntervalSec(interval);
    }
    if (step.global !== undefined) sandbox.player.auto.autobuyersOn = step.global;
    const globalBefore = sandbox.player.auto.autobuyersOn;
    const actualSequence = executor.hostingTick(step.now);
    const actualAnchor = executor.debugState().hosting.anchorAt;
    const wasmSequence = wasm.oreki_hosting_clock_advance(clock, Number(enabled), step.now, interval);
    const wasmAdvanced = wasm.oreki_hosting_clock_advanced(clock) === 1;
    assert.equal(wasmSequence, actualSequence, `步骤 ${index}: 序号`);
    assert.equal(wasm.oreki_hosting_clock_anchor(clock), actualAnchor, `步骤 ${index}: 锚点`);
    assert.equal(wasmAdvanced, actualSequence !== previousSequence, `步骤 ${index}: 有效节拍`);
    assert.equal(sandbox.player.auto.autobuyersOn, wasmAdvanced && !globalBefore ? true : globalBefore,
      `步骤 ${index}: 原版总开关`);
    previousSequence = actualSequence;
  }
  // 固定种子覆盖更多真实时钟和配置变化，确保结果可复现。
  let seed = 0x4f72656b;
  let now = 1_000_000;
  for (let index = 0; index < 1_000; index += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    now += seed % 80_001;
    enabled = (seed & 7) !== 0;
    interval = (seed % 60) + 1;
    executor.setEnabled(enabled);
    executor.setIntervalSec(interval);
    const actualSequence = executor.hostingTick(now);
    const wasmSequence = wasm.oreki_hosting_clock_advance(clock, Number(enabled), now, interval);
    assert.equal(wasmSequence, actualSequence, `随机步骤 ${index}: 序号`);
    assert.equal(wasm.oreki_hosting_clock_anchor(clock), executor.debugState().hosting.anchorAt,
      `随机步骤 ${index}: 锚点`);
    assert.equal(wasm.oreki_hosting_clock_advanced(clock) === 1, actualSequence !== previousSequence,
      `随机步骤 ${index}: 有效节拍`);
    previousSequence = actualSequence;
  }
  assert.equal(wasm.oreki_hosting_clock_advance(otherClock, 1, 42, 10), 1,
    "独立实例不共享另一个时钟的序号");
  assert.equal(wasm.oreki_hosting_clock_anchor(otherClock), 42, "独立实例锚点");
  assert.ok(Number.isNaN(wasm.oreki_hosting_clock_advance(0, 1, 0, 10)), "空句柄不能推进");
  assert.ok(Number.isNaN(wasm.oreki_hosting_clock_anchor(0)), "空句柄没有锚点");
  assert.equal(wasm.oreki_hosting_clock_advanced(0), 0, "空句柄没有有效节拍");
  wasm.oreki_hosting_clock_free(0);
  console.log(`WASM 与生产 JavaScript 托管时钟差分：${steps.length} 个边界、1000 个固定种子步骤及独立实例通过`);
} finally {
  wasm.oreki_hosting_clock_free(clock);
  wasm.oreki_hosting_clock_free(otherClock);
}
