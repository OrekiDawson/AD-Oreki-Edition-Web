import test from "node:test";
import assert from "node:assert/strict";
import Decimal from "../../modules/break_infinity.js";
import { GameEnd, END_STATE_MARKERS } from "../../src/core/celestials/pelle/game-end.js";
import { GameStorage } from "../../src/core/storage/storage.js";
import { GameSaveSerializer } from "../../src/core/storage/serializer.js";

test("佩勒终局判据、存档失败恢复和旧通关标记", t => {
  let now = 100000;
  t.mock.method(Date, "now", () => now);
  globalThis.player = { isGameEnd: false, celestials: { pelle: { records: {} } } };
  globalThis.ui = { $viewModel: { modal: {} } };
  Object.assign(globalThis, {
    GameStorage, GameEnd, END_STATE_MARKERS,
    GlyphSelection: { active: false },
    GameIntervals: { save: { restart() {} } },
    GameSaveSerializer,
    GameUI: { notify: { error() { notifications++; } } },
    localStorage: { values: {}, setItem(key, value) { this.values[key] = value; } },
  });
  let notifications = 0;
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
  let failedWrites = 0;
  localStorage.setItem = () => { failedWrites++; throw new Error("storage unavailable"); };
  assert.doesNotThrow(() => GameEnd.gameLoop(50));
  assert.equal(player.isGameEnd, false);
  assert.equal(notifications, 1);
  GameEnd.gameLoop(50);
  assert.equal(failedWrites, 1);
  localStorage.setItem = setItem;
  now += 30000;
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

  // 老存档可能没有记录标记的来源；允许继续片尾，不改通关标志或完成次数。
  player.records = { fullGameCompletions: 2 };
  player.celestials.pelle.records.totalAntimatter = Decimal.pow10(1000);
  GameEnd._additionalEnd = 0;
  localStorage.values = {};
  assert.equal(GameEnd.endState, 1);
  GameEnd.gameLoop(50);
  assert.equal(player.isGameEnd, true);
  assert.equal(player.records.fullGameCompletions, 2);
  assert.ok(GameEnd.endState > 1);
  assert.equal(localStorage.values[GameStorage.localStorageKey], undefined);
});

test("旧档片尾不补发剧终成就或通关结算，真实达标仍正常结算", async t => {
  globalThis.Decimal = Decimal;
  globalThis.window = globalThis;
  globalThis.GAME_EVENT = new Proxy({}, { get: (_, name) => name });
  globalThis.GameEnd = GameEnd;
  globalThis.END_STATE_MARKERS = END_STATE_MARKERS;
  const { normalAchievements } = await import("../../src/core/secret-formula/achievements/normal-achievements.js");
  const { NG } = await import("../../src/core/new-game.js");
  const { default: NewGame } = await import("../../src/components/tabs/celestial-pelle/NewGame.js");
  globalThis.NG = NG;
  const achievement = normalAchievements.find(item => item.id === 188);
  let unlocks = 0;
  globalThis.GlyphAppearanceHandler = { lockedSets: [{}], chosenFromModal: null, unlockSet() { unlocks++; } };
  globalThis.GameStorage = { save() {} };
  t.mock.method(globalThis, "setTimeout", () => 0);
  t.mock.method(NG, "restartWithCarryover", () => {});

  for (const [exponent, eligible] of [[1000, false], [9e15, true]]) {
    globalThis.player = {
      isGameEnd: true,
      celestials: { pelle: { doomed: true, records: { totalAntimatter: Decimal.pow10(exponent) } } },
      records: { fullGameCompletions: 2 },
      speedrun: { isActive: true, previousRuns: {}, records: [], achievementTimes: {} }
    };
    GameEnd.removeAdditionalEnd = false;
    GameEnd._additionalEnd = 13;
    GlyphAppearanceHandler.chosenFromModal = { name: "待选皮肤" };
    const view = NewGame.data();
    NewGame.methods.update.call(view);
    assert.equal(view.completedOriginalEnd, eligible);
    assert.equal(achievement.checkRequirement(), eligible);
    NewGame.methods.startNewGame();
    assert.equal(player.records.fullGameCompletions, eligible ? 3 : 2);
    assert.equal(Object.keys(player.speedrun.previousRuns).length, eligible ? 1 : 0);
    assert.equal(unlocks, eligible ? 1 : 0);
    if (!eligible) assert.equal(GlyphAppearanceHandler.chosenFromModal, null);
  }
});

test("携带重置只写完整存档，中断或写入失败保留原档并可重试", async t => {
  const { NG } = await import("../../src/core/new-game.js");
  const priorPlayer = () => ({
    options: { confirmations: {}, news: { enabled: false }, notation: "test", notationDigits: { comma: 3, notation: 6 } },
    secretUnlocks: {}, secretAchievementBits: [3],
    reality: { automator: { constants: { k: 1 }, constantSortOrder: [], scripts: { a: "carry" } },
      glyphs: { cosmetics: { unlockedFromNG: ["old"] } } },
    records: { fullGameCompletions: 2, previousRunRealTime: 10, realTimePlayed: 20 },
    speedrun: { previousRuns: { 1: { name: "run" } }, isUnlocked: true },
    timestudy: { presets: [{ name: "preset" }] }
  });
  const freshPlayer = () => ({
    options: { confirmations: {}, news: {} }, secretUnlocks: {}, secretAchievementBits: [],
    reality: { automator: {}, glyphs: {} }, records: { fullGameCompletions: 0 }, speedrun: {}, timestudy: {}
  });
  let disk, failWrite = false, failBeforeWrite = false, notices = 0, writes = 0;
  Object.assign(globalThis, {
    DEV: false, GameStorage, GameSaveSerializer, Player: { defaultStart: {} },
    Modal: { hideAll() {} }, Quote: { clearAll() {} }, Glyphs: { allGlyphs: [] },
    Tab: { dimensions: { antimatter: { show() {} } } }, Cloud: { resetTempState() {} },
    ui: { view: {}, $viewModel: { modal: {} } },
    Themes: { find: () => ({ set() { if (failBeforeWrite) throw new Error("interrupted"); } }) },
    Theme: { currentName: () => "test" }, Notations: { all: [{ name: "test", setAsCurrent() {} }] },
    GameIntervals: { save: { restart() {} } }, GlyphSelection: { active: false },
    GameEnd: { endState: 0, removeAdditionalEnd: false }, END_STATE_MARKERS,
    GameUI: { notify: { error() { notices++; } } },
    localStorage: { setItem(key, value) { writes++; if (failWrite) throw new Error("storage unavailable"); disk = value; } }
  });
  t.mock.method(GameStorage, "loadPlayerObject", () => {
    globalThis.player = freshPlayer();
    GameStorage.saves[0] = player;
  });
  const resetScenario = () => {
    globalThis.player = priorPlayer();
    GameStorage.currentSlot = 0;
    GameStorage.saves = { 0: player };
    disk = GameSaveSerializer.serialize({ current: 0, saves: GameStorage.saves });
    writes = 0;
  };
  resetScenario();
  const before = disk;
  failBeforeWrite = true;
  assert.throws(() => NG.restartWithCarryover(), /interrupted/);
  assert.equal(writes, 0);
  assert.equal(disk, before);
  failBeforeWrite = false;

  resetScenario();
  const beforeFailure = disk;
  failWrite = true;
  assert.doesNotThrow(() => NG.restartWithCarryover());
  assert.equal(disk, beforeFailure);
  assert.equal(notices, 1);
  assert.equal(player.records.fullGameCompletions, 2);
  failWrite = false;
  GameStorage.save(true);
  const restored = GameSaveSerializer.deserialize(disk).saves[0];
  assert.equal(restored.records.fullGameCompletions, 2);
  assert.equal(restored.reality.automator.scripts.a, "carry");
  assert.equal(restored.timestudy.presets[0].name, "preset");
  assert.deepEqual(restored.reality.glyphs.cosmetics.unlockedFromNG, ["old"]);

  resetScenario();
  NG.restartWithCarryover();
  assert.equal(writes, 1);
  const complete = GameSaveSerializer.deserialize(disk).saves[0];
  assert.equal(complete.records.fullGameCompletions, 2);
  assert.equal(complete.reality.automator.scripts.a, "carry");

  resetScenario();
  GameStorage.hardReset();
  assert.equal(writes, 1);
  assert.equal(GameSaveSerializer.deserialize(disk).saves[0].records.fullGameCompletions, 0);
});
