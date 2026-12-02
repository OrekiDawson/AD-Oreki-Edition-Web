import test from "node:test";
import assert from "node:assert/strict";
import Decimal from "../../modules/break_infinity.js";
import { GameEnd, END_STATE_MARKERS } from "../../src/core/celestials/pelle/game-end.js";
import { GameStorage } from "../../src/core/storage/storage.js";

test("佩勒终局判据与冻结原版一致，膨胀重置记录不会提前通关", () => {
  globalThis.player = { isGameEnd: false, celestials: { pelle: { records: {} } } };
  globalThis.ui = { $viewModel: { modal: {} } };
  Object.assign(globalThis, {
    GameStorage, GameEnd, END_STATE_MARKERS,
    GlyphSelection: { active: false },
    GameIntervals: { save: { restart() {} } },
    GameSaveSerializer: { serialize: JSON.stringify },
    localStorage: { values: {}, setItem(key, value) { this.values[key] = value; } },
  });
  GameStorage.currentSlot = 0;
  GameStorage.saves[0] = player;
  GameEnd._additionalEnd = 0;
  GameEnd.removeAdditionalEnd = false;

  for (const exponent of [1000, 180000, 8.9e15]) {
    player.celestials.pelle.records.totalAntimatter = Decimal.pow10(exponent);
    assert.ok(GameEnd.endState < 1, `exponent ${exponent}`);
    GameEnd.gameLoop(50);
    assert.equal(player.isGameEnd, false);
  }
  assert.equal(localStorage.values[GameStorage.localStorageKey], undefined);

  player.celestials.pelle.records.totalAntimatter = Decimal.pow10(9.1e15);
  assert.ok(GameEnd.endState >= 1);
  ui.$viewModel.modal.progressBar = {};
  GameEnd.gameLoop(50);
  assert.equal(player.isGameEnd, false);
  delete ui.$viewModel.modal.progressBar;
  GlyphSelection.active = true;
  GameEnd.gameLoop(50);
  assert.equal(player.isGameEnd, false);
  assert.equal(localStorage.values[GameStorage.localStorageKey], undefined);
  GlyphSelection.active = false;
  const setItem = localStorage.setItem;
  localStorage.setItem = () => { throw new Error("storage unavailable"); };
  assert.throws(() => GameEnd.gameLoop(50), /storage unavailable/);
  assert.equal(player.isGameEnd, false);
  localStorage.setItem = setItem;
  GameEnd.gameLoop(50);
  assert.equal(player.isGameEnd, true);
  assert.equal(JSON.parse(localStorage.values[GameStorage.localStorageKey]).saves[0].isGameEnd, true);

  // 跨越交互禁用线时不能绕过存档门禁；该场景仍需独立的恢复方案。
  player.isGameEnd = false;
  GameEnd._additionalEnd = 0;
  localStorage.values = {};
  player.celestials.pelle.records.totalAntimatter = Decimal.pow10(1e28);
  assert.equal(GameStorage.canSave(), false);
  GameEnd.gameLoop(50);
  assert.equal(player.isGameEnd, false);
  assert.equal(localStorage.values[GameStorage.localStorageKey], undefined);
});
