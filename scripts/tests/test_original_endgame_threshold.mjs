import test from "node:test";
import assert from "node:assert/strict";
import Decimal from "../../modules/break_infinity.js";
import { GameEnd, END_STATE_MARKERS } from "../../src/core/celestials/pelle/game-end.js";
import { GameStorage } from "../../src/core/storage/storage.js";
import { GameSaveSerializer } from "../../src/core/storage/serializer.js";

test("佩勒终局判据与冻结原版一致，膨胀重置记录不会提前通关", () => {
  globalThis.player = { isGameEnd: false, celestials: { pelle: { records: {} } } };
  globalThis.ui = { $viewModel: { modal: {} } };
  Object.assign(globalThis, {
    GameStorage, GameEnd, END_STATE_MARKERS,
    GlyphSelection: { active: false },
    GameIntervals: { save: { restart() {} } },
    GameSaveSerializer,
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
  assert.equal(GameSaveSerializer.deserialize(localStorage.values[GameStorage.localStorageKey]).saves[0].isGameEnd, true);

  // 超大单拍仍须走正常存档门禁，再从终局动画起点开始。
  player.isGameEnd = false;
  GameEnd._additionalEnd = 0;
  localStorage.values = {};
  player.celestials.pelle.records.totalAntimatter = Decimal.pow10(1e28);
  assert.equal(GameEnd.endState, 1);
  GlyphSelection.active = true;
  assert.equal(GameStorage.canSave(), false);
  GameEnd.gameLoop(50);
  assert.equal(player.isGameEnd, false);
  GlyphSelection.active = false;
  assert.equal(GameStorage.canSave(), true);
  GameEnd.gameLoop(50);
  assert.equal(player.isGameEnd, true);
  const saved = GameSaveSerializer.deserialize(localStorage.values[GameStorage.localStorageKey]);
  assert.equal(saved.saves[0].isGameEnd, true);
  // break_infinity 的上限是指数 9e15，超出后存档编码为 Infinity。
  assert.equal(saved.saves[0].celestials.pelle.records.totalAntimatter, "Infinity");
  assert.equal(new Decimal(saved.saves[0].celestials.pelle.records.totalAntimatter).log10(), 9e15);
  assert.ok(GameEnd.endState > 1 && GameEnd.endState < END_STATE_MARKERS.INTERACTIVITY_DISABLED);

  // 老存档可能没有记录标记的来源；不据此删除通关标志或完成次数。
  player.records = { fullGameCompletions: 2 };
  player.celestials.pelle.records.totalAntimatter = Decimal.pow10(1000);
  GameEnd._additionalEnd = 0;
  localStorage.values = {};
  GameEnd.gameLoop(50);
  assert.equal(player.isGameEnd, true);
  assert.equal(player.records.fullGameCompletions, 2);
  assert.equal(localStorage.values[GameStorage.localStorageKey], undefined);
});
