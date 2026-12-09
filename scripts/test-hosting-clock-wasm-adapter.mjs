import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createWasmHostingClock } from "../src/core/oreki-hosting-clock-wasm.js";
import {
  OFFLINE_SIMULATION_MODE, installWasmOfflineSimulationPolicy, offlineSimulationMode,
} from "../src/core/storage/oreki-offline-simulation-policy.js";

const wasm = await readFile(new URL(
  "../crates/oreki-core/target/wasm32-unknown-unknown/release/oreki_core.wasm", import.meta.url,
));
const fetchWasm = async () => new Response(wasm, { status: 200 });
const first = await createWasmHostingClock("fixture.wasm", fetchWasm);
const second = await createWasmHostingClock("fixture.wasm", fetchWasm);
try {
  assert.deepEqual(first.advance(true, 0, 10), { sequence: 1, advanced: true, anchorMs: 0 });
  assert.deepEqual(first.advance(true, 9_999, 10), { sequence: 1, advanced: false, anchorMs: 0 });
  assert.deepEqual(first.advance(true, 10_000, 10), { sequence: 2, advanced: true, anchorMs: 10_000 });
  assert.deepEqual(first.advance(false, 20_000, 10), { sequence: 2, advanced: false, anchorMs: 10_000 });
  assert.deepEqual(second.advance(true, 42, 1), { sequence: 1, advanced: true, anchorMs: 42 });
  for (const args of [[true, NaN, 10], [true, 0, 0], [true, 0, 61], [true, 0, 1.5], [1, 0, 10]]) {
    assert.throws(() => first.advance(...args), TypeError);
  }
  assert.deepEqual(first.advance(true, 20_000, 10), { sequence: 3, advanced: true, anchorMs: 20_000 });

  const values = [NaN, Infinity, -Infinity, -1, 0, 9999.75, 10000, 10000.25, 49999.75, 50000, 50000.25];
  let rng = 0x589b2468;
  for (let i = 0; i < 512; i++) {
    rng ^= rng << 13;
    rng ^= rng >>> 17;
    rng ^= rng << 5;
    values.push((rng >>> 0) % 80000 - 1000 + (i % 4) / 4);
  }
  const baseline = values.map(offlineSimulationMode);
  assert.deepEqual(values.map(first.offlineSimulationMode), baseline);
  installWasmOfflineSimulationPolicy(first.offlineSimulationMode);
  assert.deepEqual(values.map(offlineSimulationMode), baseline);

  // 错误结果不能丢掉恢复流程，也不能让以后每次恢复都调用已失败的策略。
  let calls = 0;
  const previousWarn = console.warn;
  const warnings = [];
  console.warn = message => warnings.push(message);
  try {
    installWasmOfflineSimulationPolicy(() => {
      calls++;
      return 99;
    });
    assert.equal(offlineSimulationMode(40000), OFFLINE_SIMULATION_MODE.FAST);
    assert.equal(offlineSimulationMode(50000), OFFLINE_SIMULATION_MODE.FULL);
    assert.equal(calls, 1);
    assert.equal(warnings.length, 1);
  } finally {
    installWasmOfflineSimulationPolicy(null);
    console.warn = previousWarn;
  }
} finally {
  first.dispose();
  second.dispose();
}
first.dispose();
assert.throws(() => first.advance(true, 0, 10), /已释放/);
await assert.rejects(() => createWasmHostingClock("missing", async () => new Response(null, { status: 404 })), /HTTP 404/);
await assert.rejects(() => createWasmHostingClock("bad", async () => new Response("bad")), WebAssembly.CompileError);
await assert.rejects(
  () => createWasmHostingClock("empty", async () => new Response(Uint8Array.from([0, 97, 115, 109, 1, 0, 0, 0]))),
  /缺少接口/,
);
await assert.rejects(() => createWasmHostingClock("offline", async () => { throw new Error("offline"); }), /offline/);
console.log("WASM 适配器：托管时钟、523 个离线策略差分输入及失败回退通过");
