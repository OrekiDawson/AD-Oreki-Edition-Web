import test from "node:test";
import assert from "node:assert/strict";
import { GameStorage } from "../../src/core/storage/storage.js";

test("硬重置等待携带事务恢复，事务内部重置仍可执行", t => {
  const original = { id: "original" };
  const defaults = { id: "default" };
  const notices = [];
  let loaded = 0;
  let saved = 0;
  const saveCalls = [];
  let tabs = 0;
  let clouds = 0;
  let failRecovery = true;
  Object.assign(globalThis, {
    player: original,
    Player: { defaultStart: defaults },
    GameUI: { notify: { error: message => notices.push(message) } },
    Tab: { dimensions: { antimatter: { show() { tabs++; } } } },
    Cloud: { resetTempState() { clouds++; } },
    GameSaveSerializer: { serialize: () => "snapshot" },
    GameEnd: {}, GlyphAppearanceHandler: {}
  });
  GameStorage.carryoverResetBlocked = true;
  GameStorage.carryoverResetSnapshot = "snapshot";
  GameStorage.pendingImportSteamSync = { player: original };
  const pending = GameStorage.pendingImportSteamSync;
  const slots = { 0: original };
  GameStorage.saves = slots;
  t.mock.method(GameStorage, "restoreCarryoverReset", () => {
    if (failRecovery) throw new Error("restore failed");
    GameStorage.carryoverResetBlocked = false;
  });
  t.mock.method(GameStorage, "loadPlayerObject", p => { loaded++; globalThis.player = p; });
  t.mock.method(GameStorage, "save", (...args) => {
    saved++;
    saveCalls.push({ player, blocked: GameStorage.carryoverResetBlocked, args });
    return true;
  });

  GameStorage.hardReset();
  assert.equal(player, original);
  assert.equal(GameStorage.saves, slots);
  assert.equal(GameStorage.pendingImportSteamSync, pending);
  assert.equal(GameStorage.carryoverResetBlocked, true);
  assert.equal(GameStorage.carryoverResetSnapshot, "snapshot");
  assert.deepEqual([loaded, saved, tabs, clouds], [0, 0, 0, 0]);
  assert.deepEqual(saveCalls, []);
  assert.match(notices[0], /原存档恢复失败/);

  failRecovery = false;
  GameStorage.hardReset();
  assert.equal(player, defaults);
  assert.deepEqual([loaded, saved, tabs, clouds], [1, 1, 1, 1]);
  assert.deepEqual(saveCalls, [{ player: defaults, blocked: false, args: [true] }]);

  player = original;
  assert.equal(GameStorage.commitCarryoverReset(() => GameStorage.hardReset(false)), true);
  assert.equal(player, defaults);
  assert.deepEqual([loaded, saved, tabs, clouds], [2, 2, 2, 2]);
  assert.deepEqual(saveCalls, [
    { player: defaults, blocked: false, args: [true] },
    { player: defaults, blocked: false, args: [true] }
  ]);
  assert.equal(GameStorage.carryoverResetBlocked, false);
  failRecovery = true;
  assert.equal(GameStorage.commitCarryoverReset(() => { throw new Error("prepare failed"); }), false);
  assert.equal(GameStorage.carryoverResetPreparing, false);
  assert.equal(GameStorage.carryoverResetBlocked, true);
  GameStorage.hardReset();
  assert.deepEqual([loaded, saved, tabs, clouds], [2, 2, 2, 2]);
  assert.equal(saveCalls.length, 2);
});

test("save export restores the live speedrun flag even if serialization fails", t => {
  const old = { player: globalThis.player, Speedrun: globalThis.Speedrun, GameSaveSerializer: globalThis.GameSaveSerializer };
  t.after(() => Object.assign(globalThis, old));
  const live = { speedrun: { isSegmented: false } };
  const error = new Error("serialization failed");
  let fails = true;
  Object.assign(globalThis, {
    player: live,
    Speedrun: { setSegmented(value) { live.speedrun.isSegmented = value; } },
    GameSaveSerializer: { serialize(value) {
      assert.equal(value, live);
      assert.equal(value.speedrun.isSegmented, true);
      if (fails) throw error;
      return "exported-save";
    } }
  });

  assert.throws(() => GameStorage.exportModifiedSave(), thrown => thrown === error);
  assert.equal(live.speedrun.isSegmented, false);
  fails = false;
  assert.equal(GameStorage.exportModifiedSave(), "exported-save");
  assert.equal(live.speedrun.isSegmented, false);
});
