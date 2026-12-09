import assert from "node:assert/strict";
import test from "node:test";
import { installClientCheckpoint } from "../../src/core/storage/oreki-client-checkpoint.js";

function makeLifecycle() {
  const documentTarget = new EventTarget();
  documentTarget.visibilityState = "visible";
  const pageTarget = new EventTarget();
  const state = { running: true, canSave: true, blocked: false, attempts: 0, writes: 0, error: null, errors: [] };
  const storage = {
    canSave: () => state.canSave,
    save() {
      state.attempts++;
      if (state.error) throw state.error;
      if (state.blocked) return false;
      state.writes++;
    },
  };
  const remove = installClientCheckpoint({
    documentTarget, pageTarget,
    getStorage: () => storage,
    gameIsRunning: () => state.running,
    onSaveError: error => state.errors.push(error),
  });
  const visibility = value => {
    documentTarget.visibilityState = value;
    documentTarget.dispatchEvent(new Event("visibilitychange"));
  };
  const hide = () => pageTarget.dispatchEvent(new Event("pagehide"));
  const show = () => pageTarget.dispatchEvent(new Event("pageshow"));
  return { state, remove, visibility, hide, show, documentTarget };
}

test("后台与退出事件不重复保存，回到前台后允许下一次检查点", () => {
  const { state, hide, visibility } = makeLifecycle();
  visibility("hidden");
  hide();
  visibility("hidden");
  assert.equal(state.writes, 1);
  visibility("visible");
  hide();
  visibility("hidden");
  assert.equal(state.writes, 2);
});

test("启动未完成及保存门禁禁止时不尝试写入", () => {
  const { state, hide, visibility } = makeLifecycle();
  state.running = false;
  hide();
  state.running = true;
  state.canSave = false;
  visibility("hidden");
  hide();
  assert.equal(state.attempts, 0);
  state.canSave = true;
  hide();
  assert.equal(state.writes, 1);
});

test("写盘异常不会标成已保存，后续退出仍可尝试", () => {
  const { state, visibility, hide } = makeLifecycle();
  const error = new Error("模拟存储不可写");
  state.error = error;
  visibility("hidden");
  assert.deepEqual(state.errors, [error]);
  assert.equal(state.writes, 0);
  state.error = null;
  hide();
  assert.equal(state.writes, 1);
});

test("保存入口明确返回失败时仍允许后续补做检查点", () => {
  const { state, visibility, hide } = makeLifecycle();
  state.blocked = true;
  visibility("hidden");
  assert.equal(state.attempts, 1);
  assert.equal(state.writes, 0);
  state.blocked = false;
  hide();
  assert.equal(state.writes, 1);
});

test("页面从缓存回到可见时可再次保存，解除监听后无写入", () => {
  const { state, hide, show, documentTarget, remove } = makeLifecycle();
  hide();
  documentTarget.visibilityState = "visible";
  show();
  hide();
  assert.equal(state.writes, 2);
  remove();
  hide();
  show();
  hide();
  assert.equal(state.writes, 2);
});
