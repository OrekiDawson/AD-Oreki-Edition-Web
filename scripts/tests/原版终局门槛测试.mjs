import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Decimal from "../../modules/break_infinity.js";
import { GameEnd, END_STATE_MARKERS } from "../../src/core/celestials/pelle/game-end.js";
import { GameStorage } from "../../src/core/storage/storage.js";
import { GameIntervals as RealGameIntervals } from "../../src/core/intervals.js";
import { waitForSteamAchievements } from "../../src/core/achievements/Steam成就同步.js";
import { GameSaveSerializer } from "../../src/core/storage/serializer.js";
import { migrations } from "../../src/core/storage/migrations.js";
import BackupEntry from "../../src/components/modals/options/BackupEntry.js";

test("备份弹窗恢复失败保留槽位及临时标志，重试成功后继续加载", t => {
  const previousGlobals = { player: globalThis.player, GameStorage: globalThis.GameStorage,
    GameUI: globalThis.GameUI, Modal: globalThis.Modal, localStorage: globalThis.localStorage,
    GameSaveSerializer: globalThis.GameSaveSerializer };
  const previousStorage = Object.fromEntries(["saves", "currentSlot", "carryoverResetBlocked",
    "ignoreBackupTimer", "offlineEnabled", "oldBackupTimer"].map(key => [key, GameStorage[key]]));
  t.after(() => { Object.assign(globalThis, previousGlobals); Object.assign(GameStorage, previousStorage); });
  const backup = { id: "backup" };
  const slots = { 0: { id: "current" }, 1: { id: "other" } };
  const disk = new Map([["current", "current disk"], ["backup", "backup disk"]]);
  const notices = [];
  let hidden = 0;
  let reserveWrites = 0;
  const saveCalls = [];
  let loaded;
  let failure = true;
  Object.assign(globalThis, {
    GameStorage, GameSaveSerializer,
    player: { options: { loadBackupWithoutOffline: true }, backupTimer: 42 },
    GameUI: { notify: { error: message => notices.push(message), info() {} } },
    Modal: { hide() { hidden++; } },
    localStorage: { getItem: () => disk.get("backup"), setItem(key, value) { disk.set(key, value); } }
  });
  t.mock.method(GameSaveSerializer, "deserialize", () => backup);
  t.mock.method(GameStorage, "restoreCarryoverReset", () => {
    if (failure) throw new Error("rollback failed");
    GameStorage.carryoverResetBlocked = false;
  });
  t.mock.method(GameStorage, "saveToReserveSlot", () => { reserveWrites++; });
  t.mock.method(GameStorage, "loadPlayerObject", value => { loaded = value; });
  t.mock.method(GameStorage, "loadBackupTimes", () => {});
  t.mock.method(GameStorage, "resetBackupTimer", () => {});
  t.mock.method(GameStorage, "save", (...args) => { saveCalls.push(args); return true; });
  GameStorage.saves = slots;
  GameStorage.currentSlot = 0;
  GameStorage.carryoverResetBlocked = true;
  GameStorage.ignoreBackupTimer = false;
  GameStorage.offlineEnabled = true;
  GameStorage.oldBackupTimer = 999;
  const entry = { slotData: { id: 1 }, get save() { return BackupEntry.computed.save.call(this); } };

  BackupEntry.methods.load.call(entry);
  assert.equal(hidden, 0);
  assert.equal(reserveWrites, 0);
  assert.deepEqual(saveCalls, []);
  assert.equal(loaded, undefined);
  assert.deepEqual(GameStorage.saves, slots);
  assert.deepEqual(GameStorage.saves, { 0: { id: "current" }, 1: { id: "other" } });
  assert.equal(GameStorage.currentSlot, 0);
  assert.equal(GameStorage.ignoreBackupTimer, false);
  assert.equal(GameStorage.offlineEnabled, true);
  assert.equal(GameStorage.oldBackupTimer, 999);
  assert.equal(GameStorage.carryoverResetBlocked, true);
  assert.match(notices[0], /原存档恢复失败/);
  assert.deepEqual([...disk], [["current", "current disk"], ["backup", "backup disk"]]);

  failure = false;
  BackupEntry.methods.load.call(entry);
  assert.equal(hidden, 1);
  assert.equal(reserveWrites, 1);
  assert.deepEqual(saveCalls, [[true]]);
  assert.equal(loaded, backup);
  assert.equal(GameStorage.carryoverResetBlocked, false);
});

test("佩勒终局判据、存档失败恢复和旧通关标记", async t => {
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
  const { evaluateCondition } = await import("../../src/core/oreki-smart-strategy.js");
  const spec = JSON.parse(readFileSync(new URL("../../src/core/oreki-smart-strategy.json", import.meta.url)));
  const milestone = spec.goals.find(goal => goal.id === "reach-end-state").done;
  assert.equal(evaluateCondition(milestone), false);
  player.celestials.pelle.records.totalAntimatter = Decimal.pow10(9e15);
  assert.equal(evaluateCondition(milestone), true);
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
  globalThis.GameStorage = { save() {}, commitCarryoverReset(fn) { fn(); return true; } };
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

test("携带重置只写完整存档，失败后禁止自动保存覆盖原档", async t => {
  const { NG } = await import("../../src/core/new-game.js");
  const priorPlayer = () => ({
    antimatter: 10,
    options: { confirmations: {}, animations: {}, news: { enabled: false }, notation: "test", notationDigits: { comma: 3, notation: 6 } },
    secretUnlocks: {}, secretAchievementBits: [3],
    reality: { automator: { constants: { k: 1 }, constantSortOrder: [], scripts: { a: "carry" } },
      glyphs: { cosmetics: { unlockedFromNG: ["old"] } } },
    records: { fullGameCompletions: 2, previousRunRealTime: 10, realTimePlayed: 20 },
    speedrun: { previousRuns: { 1: { name: "run" } }, isUnlocked: true },
    isGameEnd: true, celestials: { pelle: { doomed: true } },
    timestudy: { presets: [{ name: "preset" }] }
  });
  const freshPlayer = () => ({
    options: { confirmations: {}, news: {} }, secretUnlocks: {}, secretAchievementBits: [],
    reality: { automator: {}, glyphs: {} }, records: { fullGameCompletions: 0 }, speedrun: {}, timestudy: {}
  });
  let disk, failWrite = false, failBeforeWrite = false, failRestore = false, notices = 0, writes = 0;
  Object.assign(globalThis, {
    DEV: false, GameStorage, GameSaveSerializer, Player: { defaultStart: {} },
    Modal: { hideAll() {} }, Quote: { clearAll() {} }, Glyphs: { allGlyphs: [] },
    Tab: { dimensions: { show() {}, antimatter: { show() {} } } },
    Tabs: { findRestorableTab() {} }, Cloud: { resetTempState() {} },
    Achievements: { updateSteamStatus() {} },
    ui: { view: {}, $viewModel: { modal: {} } },
    Themes: { find: () => ({ set() { if (failBeforeWrite) throw new Error("interrupted"); } }) },
    Theme: { currentName: () => "test" }, Notations: { all: [{ name: "test", setAsCurrent() {} }] },
    GameIntervals: { save: { restart() {} } }, GlyphSelection: { active: false },
    GameEnd: { endState: 0, removeAdditionalEnd: false, hasReachedOriginalEnd: false }, END_STATE_MARKERS,
    GlyphAppearanceHandler: { chosenFromModal: null },
    GameUI: { notify: { error() { notices++; }, info() {} } },
    localStorage: { setItem(key, value) { writes++; if (failWrite) throw new Error("storage unavailable"); disk = value; } }
  });
  t.mock.method(GameStorage, "loadPlayerObject", value => {
    if (failRestore && value !== Player.defaultStart) throw new Error("restore failed");
    globalThis.player = value === Player.defaultStart ? freshPlayer() : value;
    GameStorage.saves[GameStorage.currentSlot] = player;
  });
  t.mock.method(GameStorage, "loadBackupTimes", () => {});
  t.mock.method(GameStorage, "backupOfflineSlots", () => {});
  const resetScenario = () => {
    globalThis.player = priorPlayer();
    GameStorage.currentSlot = 0;
    GameStorage.saves = { 0: player };
    GameStorage.carryoverResetBlocked = false;
    GameStorage.carryoverResetSnapshot = undefined;
    disk = GameSaveSerializer.serialize({ current: 0, saves: GameStorage.saves });
    writes = 0;
  };
  resetScenario();
  const before = disk;
  failBeforeWrite = true;
  failRestore = true;
  assert.equal(GameStorage.commitCarryoverReset(() => NG.restartWithCarryover()), false);
  assert.equal(writes, 0);
  assert.equal(disk, before);
  GameStorage.save(true);
  assert.equal(writes, 0);
  assert.equal(disk, before);
  failBeforeWrite = false;

  // 切槽恢复失败必须继续锁定且留在原槽；恢复成功后保存不得把半成品写入原槽。
  GameStorage.saves[1] = priorPlayer();
  GameStorage.saves[1].records.fullGameCompletions = 7;
  failRestore = true;
  GameStorage.loadSlot(1);
  assert.equal(GameStorage.currentSlot, 0);
  assert.equal(GameStorage.carryoverResetBlocked, true);
  assert.equal(disk, before);
  failRestore = false;
  GameStorage.loadSlot(1);
  assert.equal(GameStorage.currentSlot, 1);
  assert.equal(GameStorage.carryoverResetBlocked, false);
  player.records.fullGameCompletions = 8;
  GameStorage.save(true);
  const switched = GameSaveSerializer.deserialize(disk);
  assert.equal(switched.saves[0].records.fullGameCompletions, 2);
  assert.equal(switched.saves[0].reality.automator.scripts.a, "carry");
  assert.equal(switched.saves[1].records.fullGameCompletions, 8);

  resetScenario();
  const beforeNewGameFailure = disk;
  player.secretAchievementBits.push(188); // 这项进度晚于磁盘存档。
  failBeforeWrite = true;
  NG.startNewGame();
  failBeforeWrite = false;
  assert.deepEqual(player.secretAchievementBits, [3, 188]);
  assert.equal(GameStorage.saves[0], player);
  assert.equal(GameStorage.carryoverResetBlocked, false);
  assert.equal(disk, beforeNewGameFailure);
  GameStorage.save(true);
  assert.deepEqual(GameSaveSerializer.deserialize(disk).saves[0].secretAchievementBits, [3, 188]);

  resetScenario();
  const beforeFailure = disk;
  failWrite = true;
  assert.equal(GameStorage.commitCarryoverReset(() => NG.restartWithCarryover()), false);
  assert.equal(disk, beforeFailure);
  assert.equal(notices, 4);
  assert.equal(player.records.fullGameCompletions, 2);
  failWrite = false;
  GameStorage.save(true);
  assert.equal(GameSaveSerializer.deserialize(disk).saves[0].records.fullGameCompletions, 2);
  GameStorage.saves[1] = priorPlayer();
  GameStorage.loadSlot(1);
  player.records.fullGameCompletions = 9;
  GameStorage.save(true);
  const afterWriteFailure = GameSaveSerializer.deserialize(disk);
  assert.equal(afterWriteFailure.saves[0].records.fullGameCompletions, 2);
  assert.equal(afterWriteFailure.saves[1].records.fullGameCompletions, 9);

  resetScenario();
  assert.equal(GameStorage.commitCarryoverReset(() => NG.restartWithCarryover()), true);
  assert.equal(writes, 1);
  const complete = GameSaveSerializer.deserialize(disk).saves[0];
  assert.equal(complete.records.fullGameCompletions, 2);
  assert.equal(complete.reality.automator.scripts.a, "carry");
  assert.equal(complete.timestudy.presets[0].name, "preset");
  assert.deepEqual(complete.reality.glyphs.cosmetics.unlockedFromNG, ["old"]);

  // 执行生产速通方法；仅替换模块依赖和外部成就服务，保留其实际方法体。
  const speedrunSource = readFileSync(new URL("../../src/core/speedrun.js", import.meta.url), "utf8")
    .replace(/^import .*;\n/gm, "").replaceAll("export const ", "const ");
  class FakeMechanic { static createAccessor() { return {}; } }
  const speedrun = new Function("GameDatabase", "GameMechanicState", `${speedrunSource}\nreturn Speedrun;`)(
    { speedrunMilestones: [] }, FakeMechanic);
  let failAchievement = false;
  Object.assign(globalThis, { NG, SPEEDRUN_SEED_STATE: { FIXED: 1 }, Achievement: id => ({
    unlock() {
      GameStorage.save(true);
      if (failAchievement) throw new Error("speedrun initialization failed");
      player.secretAchievementBits.push(id);
    }
  }) });
  resetScenario();
  failAchievement = true;
  speedrun.prepareSave("test speedrun");
  failAchievement = false;
  GameStorage.save(true);
  assert.equal(GameSaveSerializer.deserialize(disk).saves[0].speedrun.isActive, undefined);
  resetScenario();
  const beforeSpeedrun = disk;
  failWrite = true;
  speedrun.prepareSave("test speedrun");
  assert.equal(disk, beforeSpeedrun);
  assert.equal(player.speedrun.isActive, undefined);
  failWrite = false;
  GameStorage.save(true);
  assert.equal(GameSaveSerializer.deserialize(disk).saves[0].speedrun.isActive, undefined);
  resetScenario();
  speedrun.prepareSave("test speedrun");
  assert.equal(writes, 1);
  const speedrunSave = GameSaveSerializer.deserialize(disk).saves[0];
  assert.equal(speedrunSave.speedrun.isActive, true);
  assert.equal(speedrunSave.speedrun.name, "test speedrun");
  assert.equal(speedrunSave.speedrun.initialSeed, speedrun.officialFixedSeed);
  assert.equal(speedrunSave.records.fullGameCompletions, 2);
  assert.deepEqual(speedrunSave.secretAchievementBits, [3, 22, 35, 76]);

  resetScenario();
  GameStorage.hardReset();
  assert.equal(writes, 1);
  assert.equal(GameSaveSerializer.deserialize(disk).saves[0].records.fullGameCompletions, 0);
});

test("切槽回滚不启动旧槽异步离线补算", async t => {
  const now = Date.now();
  const makePlayer = (id, lastUpdate) => ({
    id, antimatter: 10, version: migrations.firstRealityMigration, lastUpdate,
    options: { news: {}, notation: "test", notationDigits: { comma: 3, notation: 6 }, offlineProgress: true, updateRate: 73 },
    speedrun: { offlineTimeUsed: 0 }, celestials: { enslaved: {} }
  });
  const original = makePlayer("A", now - 60000);
  const target = makePlayer("B", now);
  let simulated = [];
  let restarts = 0;
  Object.assign(globalThis, {
    player: original, GameSaveSerializer, Player: { defaultStart: {} },
    ui: { view: {}, $viewModel: { modal: {} } }, GlyphSelection: { active: false },
    GameEnd: { endState: 0, removeAdditionalEnd: false }, END_STATE_MARKERS,
    GameIntervals: { restart() { restarts++; }, save: { restart() {} } },
    GameUI: { update() {}, notify: { error() {}, info() {} } }, AlchemyResources: { all: [] },
    localStorage: { setItem() {} },
    ECTimeStudyState: { invalidateCachedRequirements() {} }, recalculateAllGlyphs() {}, checkPerkValidity() {},
    V: { updateTotalRunUnlocks() {} }, Enslaved: {}, Theme: { currentName: () => "test", set() {} },
    Glyphs: {}, Notations: { find: () => ({ setAsCurrent() {} }) },
    EventHub: { dispatch() {} }, GAME_EVENT: {}, AutomatorBackend: { initializeFromSave() {} },
    Lazy: { invalidateAll() {} }, Speedrun: { isPausedAtStart: () => false },
    Achievement: () => ({ tryUnlock() {} }),
    Tabs: { findRestorableTab() {} }, Tab: { dimensions: { show() {} } },
    Modal: { hideAll() {} }, Cloud: { resetTempState() {} }, Achievements: { updateSteamStatus() {} },
    simulateTime() {
      simulated.push(player.id);
      setImmediate(() => { player.id += "-离线补算"; });
    }
  });
  t.mock.method(migrations, "patchPreReality", value => value);
  t.mock.method(migrations, "patchPostReality", value => value);
  t.mock.method(GameStorage, "loadBackupTimes", () => {});
  t.mock.method(GameStorage, "backupOfflineSlots", () => {});
  GameStorage.offlineEnabled = undefined;
  GameStorage.currentSlot = 0;
  GameStorage.saves = { 0: original, 1: target };

  // 对照：生产加载超过 50 秒的旧槽会安排延后工作，随后切换全局玩家可被污染。
  GameStorage.loadPlayerObject(original);
  globalThis.player = target;
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(simulated, ["A"]);
  assert.equal(target.id, "B-离线补算");

  target.id = "B";
  simulated = [];
  GameStorage.saves = { 0: makePlayer("半成品", now), 1: target };
  globalThis.player = GameStorage.saves[0];
  GameStorage.carryoverResetSnapshot = GameSaveSerializer.serialize(original);
  GameStorage.carryoverResetBlocked = true;
  GameStorage.loadSlot(1);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(simulated, []);
  assert.equal(player.id, "B");
  assert.equal(GameStorage.saves[0].id, "A");
  assert.equal(GameStorage.currentSlot, 1);
  assert.equal(GameStorage.carryoverResetBlocked, false);

  // 目标槽自身的离线补算仍按原有流程启动。
  simulated = [];
  const offlineTarget = makePlayer("B", now - 60000);
  GameStorage.currentSlot = 0;
  GameStorage.saves = { 0: makePlayer("半成品", now), 1: offlineTarget };
  globalThis.player = GameStorage.saves[0];
  GameStorage.carryoverResetSnapshot = GameSaveSerializer.serialize(original);
  GameStorage.carryoverResetBlocked = true;
  GameStorage.loadSlot(1);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(simulated, ["B"]);
  assert.equal(player.id, "B-离线补算");
  assert.equal(GameStorage.saves[0].id, "A");

  // 磁盘落后于内存时，生产加载入口须原地恢复快照，且不启动旧档补算。
  simulated = [];
  const unsaved = makePlayer("A", now - 60000);
  unsaved.options.updateRate = 137;
  unsaved.achievementBits = [188];
  unsaved.isGameEnd = true;
  GameStorage.currentSlot = 0;
  GameStorage.saves = { 0: unsaved };
  globalThis.player = unsaved;
  GameStorage.carryoverResetBlocked = false;
  globalThis.GameEnd = GameEnd;
  GameEnd.removeAdditionalEnd = false;
  globalThis.GameEnd.additionalEnd = 13;
  globalThis.GameEnd.creditsClosed = true;
  globalThis.GameEnd.creditsEverClosed = true;
  globalThis.GlyphAppearanceHandler = { chosenFromModal: "旧选择" };
  const olderDisk = GameSaveSerializer.serialize({ current: 0, saves: { 0: makePlayer("A", now) } });
  let disk = olderDisk;
  localStorage.setItem = (_, value) => { disk = value; };
  Enslaved.nextTickDiff = 73;
  const restartsBeforeRollback = restarts;
  assert.equal(GameStorage.commitCarryoverReset(() => {
    globalThis.GameEnd.creditsClosed = false;
    globalThis.GameEnd.creditsEverClosed = false;
    GlyphAppearanceHandler.chosenFromModal = null;
    player = makePlayer("半成品", now);
    GameStorage.saves[0] = player;
    throw new Error("恢复中断");
  }), false);
  assert.deepEqual(player.achievementBits, [188]);
  assert.equal(GameStorage.saves[0], player);
  assert.equal(globalThis.GameEnd.additionalEnd, 13);
  assert.equal(globalThis.GameEnd.creditsClosed, true);
  assert.equal(globalThis.GameEnd.creditsEverClosed, true);
  assert.equal(GlyphAppearanceHandler.chosenFromModal, "旧选择");
  assert.equal(GameStorage.carryoverResetBlocked, false);
  assert.ok(restarts > restartsBeforeRollback);
  assert.equal(Enslaved.nextTickDiff, 137);
  assert.equal(disk, olderDisk);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(simulated, []);
  assert.ok(GameEnd.endState >= END_STATE_MARKERS.SAVE_DISABLED);
  GameStorage.save(true);
  assert.equal(disk, olderDisk);

  // 导入入口先恢复事务；恢复的同步收尾失败时，不能替换玩家或报告导入成功。
  globalThis.GameEnd = { endState: 0, removeAdditionalEnd: false };
  const pending = makePlayer("待恢复", now - 60000);
  const imported = makePlayer("导入", now);
  GameStorage.saves = { 0: makePlayer("半成品", now) };
  player = GameStorage.saves[0];
  GameStorage.carryoverResetSnapshot = GameSaveSerializer.serialize(pending);
  GameStorage.carryoverResetEndState = undefined;
  GameStorage.carryoverResetBlocked = true;
  let errors = 0;
  let successes = 0;
  GameUI.notify.error = () => { errors++; };
  GameUI.notify.info = () => { successes++; };
  GameUI.update = () => { throw new Error("同步恢复失败"); };
  let secretChecks = 0;
  globalThis.tryImportSecret = () => { secretChecks++; return false; };
  Theme.tryUnlock = () => false;
  const encodedImport = GameSaveSerializer.serialize(imported);
  GameStorage.import(encodedImport);
  assert.equal(errors, 1);
  assert.equal(successes, 0);
  assert.equal(secretChecks, 0);
  assert.equal(player.id, "待恢复");
  assert.equal(GameStorage.carryoverResetBlocked, true);
  assert.ok(GameStorage.carryoverResetSnapshot);
  assert.equal(disk, olderDisk);
  GameStorage.save(true);
  assert.equal(disk, olderDisk);
  let hidden = false;
  Modal.hide = () => { hidden = true; };
  BackupEntry.methods.load.call({ save: imported, slotData: { id: 1 } });
  assert.equal(hidden, false);
  assert.equal(successes, 0);
  assert.equal(GameStorage.carryoverResetBlocked, true);
  assert.equal(disk, olderDisk);
  GameStorage.overwriteSlot(0, imported);
  assert.equal(GameStorage.saves[0].id, "待恢复");
  assert.equal(GameStorage.carryoverResetBlocked, true);

  // 同步恢复成功后，真实导入入口可以加载并序列化新档，不安排旧档离线任务。
  GameUI.update = () => {};
  Modal.message = { show() { throw new Error("导入被错误拒绝"); } };
  globalThis.Quote = { clearAll() {} };
  AutomatorBackend.clearEditor = () => {};
  GlyphAppearanceHandler.clearInvalidCosmetics = () => {};
  Tab.options = { subtabs: [{ show() {} }] };
  t.mock.method(GameStorage, "resetBackupTimer", () => {});
  simulated = [];
  const beforeRecoveryRestarts = restarts;
  GameStorage.import(encodedImport);
  assert.equal(GameStorage.carryoverResetBlocked, false);
  assert.equal(player.id, "导入");
  assert.equal(GameSaveSerializer.deserialize(disk).saves[0].id, "导入");
  assert.equal(successes, 1);
  assert.ok(restarts > beforeRecoveryRestarts);
  assert.equal(Enslaved.nextTickDiff, 73);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(simulated, []);

  // 工具入口使用真实单份备份与导入通道；回滚失败不能覆盖备份或报告成功。
  const backupValues = new Map();
  globalThis.window = { localStorage: {
    getItem(key) { return backupValues.get(key) ?? null; },
    setItem(key, value) { backupValues.set(key, value); }
  } };
  globalThis.GameStorage = GameStorage;
  Player.defaultStart.version = migrations.firstRealityMigration;
  const { OrekiSaveTool } = await import("../../src/core/oreki-tools.js");
  const backupText = JSON.stringify({ data: encodedImport, reason: "原备份", date: now });
  window.localStorage.setItem(OrekiSaveTool.backupKey, backupText);
  GameStorage.carryoverResetSnapshot = GameSaveSerializer.serialize(pending);
  GameStorage.carryoverResetBlocked = true;
  GameUI.update = () => { throw new Error("同步恢复失败"); };
  assert.equal(OrekiSaveTool.restoreBackup().ok, false);
  assert.equal(OrekiSaveTool.importText(encodedImport).ok, false);
  assert.equal(OrekiSaveTool.resetWithBackup().ok, false);
  assert.equal(window.localStorage.getItem(OrekiSaveTool.backupKey), backupText);
  assert.equal(GameStorage.carryoverResetBlocked, true);
  assert.equal(GameSaveSerializer.deserialize(disk).saves[0].id, "导入");

  GameUI.update = () => {};
  assert.equal(OrekiSaveTool.restoreBackup().ok, true);
  assert.equal(GameStorage.carryoverResetBlocked, false);
  assert.equal(GameSaveSerializer.deserialize(disk).saves[0].id, "导入");
  const savedBeforeRestore = JSON.parse(window.localStorage.getItem(OrekiSaveTool.backupKey));
  assert.equal(GameSaveSerializer.deserialize(savedBeforeRestore.data).id, "待恢复");
  assert.equal(OrekiSaveTool.importText(encodedImport).ok, true);
  assert.equal(GameSaveSerializer.deserialize(disk).saves[0].id, "导入");
  // 已载入但未落盘也必须完成各项收尾，且不能提示成功。
  const diskBeforeOfflineImport = disk;
  const pendingEncoded = GameSaveSerializer.serialize(makePlayer("待保存导入", now));
  const writeBeforePending = localStorage.setItem;
  let pendingWrites = 0;
  localStorage.setItem = (...args) => { writeBeforePending(...args); pendingWrites++; };
  const cleanup = { cloud: 0, backup: 0, tab: 0, achievements: 0 };
  Cloud.resetTempState = () => { cleanup.cloud++; };
  GameStorage.resetBackupTimer = () => { cleanup.backup++; };
  Tab.options.subtabs[0].show = () => { cleanup.tab++; };
  let resolveSteam, rejectSteam;
  Achievements.updateSteamStatus = () => {
    cleanup.achievements++;
    return new Promise((resolve, reject) => { resolveSteam = resolve; rejectSteam = reject; });
  };
  const successesBeforePending = successes;
  ui.$viewModel.modal.progressBar = {};
  const pendingImport = OrekiSaveTool.importText(pendingEncoded);
  assert.equal(pendingImport.ok, false);
  assert.match(pendingImport.message, /载入内存但尚未写入/);
  assert.match(pendingImport.message, /保存成功前不要刷新或关闭页面/);
  assert.deepEqual(cleanup, { cloud: 1, backup: 1, tab: 1, achievements: 0 });
  assert.equal(successes, successesBeforePending);
  assert.equal(disk, diskBeforeOfflineImport);
  assert.equal(pendingWrites, 0);
  assert.equal(GameStorage.save(true), false);

  // 使用生产保存定时器和受控回调：门禁期间不写，解除后下一次回调才写入。
  const previousIntervals = globalThis.GameIntervals;
  const originalSetInterval = globalThis.setInterval;
  const originalClearInterval = globalThis.clearInterval;
  const originalClampMin = Math.clampMin;
  let timerCallback;
  globalThis.setInterval = callback => { timerCallback = callback; return 1; };
  globalThis.clearInterval = () => {};
  Math.clampMin = (value, min) => Math.max(value, min);
  globalThis.GameIntervals = RealGameIntervals;
  player.options.autosaveInterval = 30000;
  try {
    RealGameIntervals.save.start();
    timerCallback();
    assert.equal(disk, diskBeforeOfflineImport);
    assert.equal(pendingWrites, 0);
    ui.$viewModel.modal.progressBar = undefined;
    const countPendingWrites = localStorage.setItem;
    localStorage.setItem = () => { throw new Error("storage unavailable"); };
    assert.throws(() => timerCallback(), /storage unavailable/);
    assert.equal(cleanup.achievements, 0);
    localStorage.setItem = countPendingWrites;
    timerCallback();
    assert.equal(pendingWrites, 1);
    assert.notEqual(disk, diskBeforeOfflineImport);
    assert.equal(GameSaveSerializer.deserialize(disk).saves[0].id, "待保存导入");
    assert.equal(cleanup.achievements, 1);
    timerCallback();
    assert.equal(cleanup.achievements, 1);
    rejectSteam(new Error("Steam unavailable"));
    await new Promise(resolve => setImmediate(resolve));
    assert.ok(GameStorage.pendingImportSteamSync);
    timerCallback();
    assert.equal(cleanup.achievements, 2);
    resolveSteam();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(GameStorage.pendingImportSteamSync, undefined);
  } finally {
    localStorage.setItem = writeBeforePending;
    RealGameIntervals.save.stop();
    globalThis.GameIntervals = previousIntervals;
    globalThis.setInterval = originalSetInterval;
    globalThis.clearInterval = originalClearInterval;
    Math.clampMin = originalClampMin;
  }

  Achievements.updateSteamStatus = () => { cleanup.achievements++; };
  // 片尾门禁和写盘异常也要收尾，保留旧磁盘且不得提示成功。
  const savedEnd = globalThis.GameEnd;
  const savedSetItem = localStorage.setItem;
  const diskBeforeFailure = disk;
  globalThis.GameEnd = { endState: END_STATE_MARKERS.SAVE_DISABLED, removeAdditionalEnd: false };
  assert.equal(GameStorage.import(encodedImport), false);
  assert.equal(disk, diskBeforeFailure);
  globalThis.GameEnd = savedEnd;
  localStorage.setItem = () => { throw new Error("storage unavailable"); };
  try {
    assert.equal(GameStorage.import(encodedImport), false);
    assert.equal(disk, diskBeforeFailure);
  } finally {
    localStorage.setItem = savedSetItem;
  }
  assert.deepEqual(cleanup, { cloud: 3, backup: 3, tab: 3, achievements: 2 });
  assert.equal(successes, successesBeforePending);

  // 已写入的导入仍会同步 Steam 成就。
  assert.equal(GameStorage.import(encodedImport), true);
  assert.equal(GameSaveSerializer.deserialize(disk).saves[0].id, "导入");
  assert.deepEqual(cleanup, { cloud: 4, backup: 4, tab: 4, achievements: 3 });

  // 待同步的导入被另一玩家替换后，不能在该玩家保存时同步旧导入。
  ui.$viewModel.modal.progressBar = {};
  assert.equal(GameStorage.import(pendingEncoded), false);
  assert.equal(cleanup.achievements, 3);
  GameStorage.loadPlayerObject(makePlayer("另一玩家", now));
  ui.$viewModel.modal.progressBar = undefined;
  assert.equal(GameStorage.save(true), true);
  assert.equal(GameSaveSerializer.deserialize(disk).saves[0].id, "另一玩家");
  assert.equal(cleanup.achievements, 3);

  // 旧请求完成不得清除换档后新导入的待同步记录。
  let resolveOld;
  Achievements.updateSteamStatus = () => new Promise(resolve => { resolveOld = resolve; });
  ui.$viewModel.modal.progressBar = {};
  assert.equal(GameStorage.import(pendingEncoded), false);
  ui.$viewModel.modal.progressBar = undefined;
  assert.equal(GameStorage.save(true), true);
  ui.$viewModel.modal.progressBar = {};
  assert.equal(GameStorage.import(encodedImport), false);
  const newerPending = GameStorage.pendingImportSteamSync;
  resolveOld();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(GameStorage.pendingImportSteamSync, newerPending);
  ui.$viewModel.modal.progressBar = undefined;
  GameStorage.loadPlayerObject(makePlayer("另一玩家", now));

  // 首次写盘成功也可重试；批次部分失败时不能重发仍在途的请求。
  let rejectFirst, resolveSecond;
  const first = new Promise((resolve, reject) => { rejectFirst = reject; });
  const second = new Promise(resolve => { resolveSecond = resolve; });
  const previousGlobals = {
    Achievements: globalThis.Achievements, GameDatabase: globalThis.GameDatabase,
    mapGameData: globalThis.mapGameData, Lazy: globalThis.Lazy,
    EventHub: globalThis.EventHub, GAME_EVENT: globalThis.GAME_EVENT
  };
  globalThis.GameDatabase = { achievements: { normal: [] } };
  globalThis.mapGameData = () => ({ compact: () => [] });
  globalThis.Lazy = class { constructor() {} static invalidateAll() {} };
  globalThis.EventHub = { logic: { on() {} }, dispatch() {} };
  globalThis.GAME_EVENT = { PERK_BOUGHT: "perk" };
  const { Achievements: realAchievements } = await import("../../src/core/achievements/normal-achievement.js");
  const { SteamRuntime } = await import("../../src/steam/steam-runtime.js");
  realAchievements.all = [{ id: 11, isUnlocked: true }, { id: 12, isUnlocked: true }];
  globalThis.Achievements = realAchievements;
  const calls = [];
  t.mock.method(SteamRuntime, "activateAchievement", id => {
    calls.push(id);
    if (calls.length > 2) return Promise.resolve();
    return id === 11 ? first : second;
  });
  try {
    assert.equal(GameStorage.import(encodedImport), true);
    assert.equal(GameSaveSerializer.deserialize(disk).saves[0].id, "导入");
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, [11, 12]);
    rejectFirst(new Error("Steam unavailable"));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(GameStorage.save(true), true);
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, [11, 12]);
    resolveSecond();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(GameStorage.save(true), true);
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, [11, 12, 11]);
    assert.equal(GameStorage.pendingImportSteamSync, undefined);
  } finally {
    Object.assign(globalThis, previousGlobals);
  }

  globalThis.tryImportSecret = () => true;
  assert.equal(OrekiSaveTool.importText(encodedImport).ok, false);
  assert.equal(OrekiSaveTool.restoreBackup().ok, false);
  globalThis.tryImportSecret = () => false;
  const lastBackup = window.localStorage.getItem(OrekiSaveTool.backupKey);
  window.localStorage.setItem = () => { throw new Error("备份空间不足"); };
  assert.equal(OrekiSaveTool.restoreBackup().ok, false);
  assert.equal(window.localStorage.getItem(OrekiSaveTool.backupKey), lastBackup);
});


test("重置界面仅在事务成功时报告成功", async t => {
  const { OrekiSaveTool } = await import("../../src/core/oreki-tools.js");
  const { default: Modal } = await import("../../src/components/modals/OrekiSaveModal.js");
  let status, infos = 0, errors = 0, actualBackup = "旧快照";
  globalThis.GameUI = { notify: { info() { infos++; }, error() { errors++; } } };
  t.mock.method(OrekiSaveTool, "getInfo", () => ({}));
  t.mock.method(OrekiSaveTool, "getBackupInfo", () => actualBackup);
  const state = {
    resetArmed: true, resetTimer: 0, backupInfo: actualBackup,
    setStatus(message, kind) { status = { message, kind }; },
    refresh: Modal.methods.refresh
  };
  const reset = t.mock.method(OrekiSaveTool, "resetWithBackup", () => {
    actualBackup = "重置前新快照";
    return { ok: false, message: "新游戏存档失败" };
  });
  Modal.methods.armReset.call(state);
  assert.deepEqual(status, { message: "新游戏存档失败", kind: "bad" });
  assert.equal(infos, 0); assert.equal(errors, 1);
  assert.equal(state.backupInfo, "重置前新快照");
  reset.mock.mockImplementation(() => ({ ok: true }));
  state.resetArmed = true;
  Modal.methods.armReset.call(state);
  assert.equal(status.kind, "ok"); assert.equal(infos, 1);

  // 导入和恢复也会在失败前替换快照，界面须展示实际内容。
  t.mock.method(OrekiSaveTool, "restoreBackup", () => {
    actualBackup = "还原前新快照";
    return { ok: false, message: "还原未落盘" };
  });
  Modal.methods.doRestore.call(state);
  assert.equal(state.backupInfo, "还原前新快照");
  assert.deepEqual(status, { message: "还原未落盘", kind: "bad" });
  state.canImport = true;
  state.importText = "待导入存档";
  t.mock.method(OrekiSaveTool, "importText", () => {
    actualBackup = "导入前新快照";
    return { ok: false, message: "已载入但未落盘" };
  });
  Modal.methods.doImport.call(state);
  assert.equal(state.backupInfo, "导入前新快照");
  assert.deepEqual(status, { message: "已载入但未落盘", kind: "bad" });
  assert.equal(state.importText, "待导入存档");
});

test("Steam 批量同步等待全部请求结束后才允许重试", async () => {
  let rejectFirst, resolveSecond, finished = false;
  const first = new Promise((resolve, reject) => { rejectFirst = reject; });
  const second = new Promise(resolve => { resolveSecond = resolve; });
  const result = waitForSteamAchievements([first, second]);
  result.catch(() => { finished = true; });
  rejectFirst(new Error("Steam unavailable"));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(finished, false);
  resolveSecond();
  await assert.rejects(result, /Steam unavailable/);
  assert.equal(finished, true);
});
