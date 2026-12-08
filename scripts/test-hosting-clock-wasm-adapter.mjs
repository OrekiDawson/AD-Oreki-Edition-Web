import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createWasmHostingClock } from "../src/core/oreki-hosting-clock-wasm.js";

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
console.log("WASM 托管时钟适配器：真实模块、隔离实例、释放及失败路径通过");
