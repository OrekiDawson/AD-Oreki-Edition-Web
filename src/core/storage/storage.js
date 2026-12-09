import { ADNotations } from "../../../modules/notations.js";

import { DEV } from "../../env.js";
import { devMigrations } from "./dev-migrations.js";
import { migrations } from "./migrations.js";
import { OFFLINE_SIMULATION_MODE, offlineSimulationMode } from "./oreki-offline-simulation-policy.js";

import { deepmergeAll } from "../../utility/deepmerge.js";

export const BACKUP_SLOT_TYPE = {
  ONLINE: 0,
  OFFLINE: 1,
  RESERVE: 2,
};

// Note: interval is in seconds, and only the first RESERVE slot is ever used. Having intervalStr as a redundant
// prop is necessary because using our TimeSpan formatting functions produces undesirable strings like "1.00 minutes"
export const AutoBackupSlots = [
  {
    id: 1,
    type: BACKUP_SLOT_TYPE.ONLINE,
    intervalStr: () => `${formatInt(1)} 分钟`,
    interval: 60,
  },
  {
    id: 2,
    type: BACKUP_SLOT_TYPE.ONLINE,
    intervalStr: () => `${formatInt(5)} 分钟`,
    interval: 5 * 60,
  },
  {
    id: 3,
    type: BACKUP_SLOT_TYPE.ONLINE,
    intervalStr: () => `${formatInt(20)} 分钟`,
    interval: 20 * 60,
  },
  {
    id: 4,
    type: BACKUP_SLOT_TYPE.ONLINE,
    intervalStr: () => `${formatInt(1)} 小时`,
    interval: 3600,
  },
  {
    id: 5,
    type: BACKUP_SLOT_TYPE.OFFLINE,
    intervalStr: () => `${formatInt(10)} 分钟`,
    interval: 10 * 60,
  },
  {
    id: 6,
    type: BACKUP_SLOT_TYPE.OFFLINE,
    intervalStr: () => `${formatInt(1)} 小时`,
    interval: 3600,
  },
  {
    id: 7,
    type: BACKUP_SLOT_TYPE.OFFLINE,
    intervalStr: () => `${formatInt(5)} 小时`,
    interval: 5 * 3600,
  },
  {
    id: 8,
    type: BACKUP_SLOT_TYPE.RESERVE,
  },
];

export const GameStorage = {
  currentSlot: 0,
  saves: {
    0: undefined,
    1: undefined,
    2: undefined
  },
  saved: 0,
  lastSaveTime: Date.now(),
  lastCloudSave: Date.now(),
  offlineEnabled: undefined,
  offlineTicks: undefined,
  lastUpdateOnLoad: 0,
  lastBackupTimes: [],
  oldBackupTimer: 0,
  ignoreBackupTimer: true,
  carryoverResetBlocked: false,
  carryoverResetSnapshot: undefined,
  carryoverResetEndState: undefined,

  // Limit offline tick count using two conditions:
  // - Ticks should never be shorter than 33ms (this would allow offline to exploit tick microstructure)
  // - Count should be limited to 1e6 (the options UI doesn't allow for this to be set above this value)
  maxOfflineTicks(simulatedMs, defaultTicks = this.offlineTicks) {
    const tickLimit = Math.clampMax(Math.floor(simulatedMs / 33), 1e6);
    return Math.clampMax(defaultTicks, tickLimit);
  },

  get localStorageKey() {
    return DEV ? "dimensionTestSave" : "dimensionSave";
  },

  backupDataKey(saveSlot, backupSlot) {
    return DEV ? `backupTestSave-${saveSlot}-${backupSlot}` : `backupSave-${saveSlot}-${backupSlot}`;
  },

  backupTimeKey(saveSlot) {
    return DEV ? `backupTestTimes-${saveSlot}` : `backupTimes-${saveSlot}`;
  },

  load() {
    const save = localStorage.getItem(this.localStorageKey);
    const root = GameSaveSerializer.deserialize(save);

    this.loadRoot(root);
    Achievements.updateSteamStatus();
  },

  loadRoot(root) {
    if (root === undefined) {
      this.currentSlot = 0;
      this.loadPlayerObject(Player.defaultStart);
      return;
    }

    if (root.saves === undefined) {
      // Migrate old format
      this.saves = {
        0: root,
        1: undefined,
        2: undefined
      };
      this.currentSlot = 0;
      this.loadPlayerObject(root);
      this.loadBackupTimes();
      this.backupOfflineSlots();
      this.save(true);
      return;
    }

    this.saves = root.saves;
    this.currentSlot = root.current;
    this.loadPlayerObject(this.saves[this.currentSlot]);
    this.loadBackupTimes();
    this.backupOfflineSlots();
  },

  recoverCarryoverBeforeLoad() {
    if (this.carryoverResetBlocked) {
      try {
        this.restoreCarryoverReset();
      } catch {
        GameUI.notify.error("原存档恢复失败，保存仍已暂停；请重试加载存档。", 10000);
        return false;
      }
    }
    return true;
  },

  loadSlot(slot) {
    if (!this.recoverCarryoverBeforeLoad()) return;
    this.currentSlot = slot;
    // Save current slot to make sure no changes are lost
    this.save(true);
    this.loadPlayerObject(this.saves[slot] ?? Player.defaultStart);
    this.loadBackupTimes();
    this.backupOfflineSlots();
    // [R103-07] 切换存档槽同样过阶段门禁：只恢复已解锁且未隐藏的页签，否则退回维度页。
    (Tabs.findRestorableTab(player.options.lastOpenTab) ?? Tab.dimensions).show(false);
    Modal.hideAll();
    Cloud.resetTempState();
    GameUI.notify.info("存档已加载");
    Achievements.updateSteamStatus();
  },

  import(saveData) {
    this.lastImportError = "";
    if (!this.recoverCarryoverBeforeLoad()) return false;
    if (tryImportSecret(saveData) || Theme.tryUnlock(saveData)) {
      return false;
    }
    const newPlayer = GameSaveSerializer.deserialize(saveData);
    if (this.checkPlayerObject(newPlayer) !== "") {
      Modal.message.show("无法加载存档（格式无法识别或无效）。");
      return false;
    }
    this.oldBackupTimer = player.backupTimer;
    Modal.hideAll();
    Quote.clearAll();
    AutomatorBackend.clearEditor();
    this.loadPlayerObject(newPlayer);
    GlyphAppearanceHandler.clearInvalidCosmetics();
    if (player.speedrun?.isActive) Speedrun.setSegmented(true);
    // 首次保存及后续重试共用同一玩家与槽位的同步状态。
    this.pendingImportSteamSync = { player, slot: this.currentSlot, completed: new Set() };
    let persisted = false;
    try {
      persisted = this.save(true);
    } catch {
      // 玩家已经载入内存；明确保留未写盘状态，不能声称导入成功。
    }
    // 玩家已经切换，即使保存受阻也必须完成载入后的清理。
    Cloud.resetTempState();
    this.resetBackupTimer();

    // This is to fix a very specific exploit: When the game is ending, some tabs get hidden
    // The options tab is the first one of those, which makes the player redirect to the Pelle tab
    // You can doom your reality even if you haven't unlocked infinity yet if you import while the Pelle tab
    // is showing
    Tab.options.subtabs[0].show();
    if (!persisted) {
      this.lastImportError = "存档已载入内存但尚未写入本地；若正在离线计算请等待结束，确认可以保存后手动保存；保存成功前不要刷新或关闭页面。";
      GameUI.notify.error(this.lastImportError, 10000);
      return false;
    }
    GameUI.notify.info("已导入存档");
    return true;
  },

  importAsFile() {
    if (GameEnd.creditsEverClosed) return;
    const reader = new FileReader();
    const text = reader.readAsText(file);
    this.import(text);
  },

  overwriteSlot(slot, saveData) {
    if (!this.recoverCarryoverBeforeLoad()) return;
    this.saves[slot] = saveData;
    if (slot === this.currentSlot) {
      this.loadPlayerObject(saveData);
    }

    this.save(true);
  },

  // Some minimal save verification; if the save is valid then this returns an empty string, otherwise it returns a
  // a string roughly stating what's wrong with the save. In order for importing to work properly, this must return
  // an empty string.
  checkPlayerObject(save) {
    // Sometimes save is the output of GameSaveSerializer.deserialize, and if that function fails then it will result
    // in the input parameter here being undefined
    if (save === undefined || save === null) return "存档解码失败（格式无效）";
    // Right now all we do is check for the existence of an antimatter prop, but if we wanted to do further save
    // verification then here's where we'd do it
    if (save.money === undefined && save.antimatter === undefined) return "存档中没有“antimatter”属性";

    // Recursively check for any NaN props and add any we find to an array
    const invalidProps = [];
    function checkNaN(obj, path) {
      let hasNaN = false;
      for (const key in obj) {
        const prop = obj[key];
        let thisNaN;
        switch (typeof prop) {
          case "object":
            thisNaN = checkNaN(prop, `${path}.${key}`);
            hasNaN = hasNaN || thisNaN;
            break;
          case "number":
            thisNaN = Number.isNaN(prop);
            hasNaN = hasNaN || thisNaN;
            if (thisNaN) invalidProps.push(`${path}.${key}`);
            break;
          case "string":
            // If we're attempting to import, all NaN entries will still be strings
            thisNaN = prop === "NaN";
            hasNaN = hasNaN || thisNaN;
            if (thisNaN) invalidProps.push(`${path}.${key}`);
            break;
        }
      }
      return hasNaN;
    }
    checkNaN(save, "player");

    if (invalidProps.length === 0) return "";
    return `找到 ${format(invalidProps.length)} 个 NaN 的存档数据：
      ${invalidProps.join("、")}`;
  },

  // A few things in the current game state can prevent saving, which we want to do for all forms of saving
  canSave(ignoreSimulation = false) {
    if (this.carryoverResetBlocked) return false;
    const isSelectingGlyph = GlyphSelection.active;
    const isSimulating = ui.$viewModel.modal.progressBar !== undefined && !ignoreSimulation;
    const isEnd = (GameEnd.endState >= END_STATE_MARKERS.SAVE_DISABLED && !GameEnd.removeAdditionalEnd) ||
      GameEnd.endState >= END_STATE_MARKERS.INTERACTIVITY_DISABLED;
    return !isEnd && !(isSelectingGlyph || isSimulating);
  },

  save(silent = true, manual = false) {
    if (!this.canSave()) return false;
    this.lastSaveTime = Date.now();
    GameIntervals.save.restart();
    if (manual && ++this.saved > 99) SecretAchievement(12).unlock();
    const root = {
      current: this.currentSlot,
      saves: this.saves
    };
    localStorage.setItem(this.localStorageKey, GameSaveSerializer.serialize(root));
    const pending = this.pendingImportSteamSync;
    if (pending && !pending.inFlight && pending.player === player && pending.slot === this.currentSlot &&
        this.saves[this.currentSlot] === player) {
      pending.inFlight = true;
      try {
        Promise.resolve(Achievements.updateSteamStatus({ awaitResult: true, completed: pending.completed })).then(() => {
          if (this.pendingImportSteamSync === pending) this.pendingImportSteamSync = undefined;
        }).catch(() => {
          // 请求失败时保留此玩家的待同步状态，由下次保存重试。
          pending.inFlight = false;
        });
      } catch {
        pending.inFlight = false;
      }
    }
    if (!silent) GameUI.notify.info("游戏已存档");
    return true;
  },

  // Saves a backup, updates save timers (this is called before nextBackup is updated), and then saves the timers too.
  // When checking offline backups, this call typically resolves during offline progress simulation, so in this case
  // we want to ignore that (which saves the game state pre-simulation). This is because it's messier and less useful
  // to the player if we instead defer the call until after simulation
  saveToBackup(backupSlot, backupTimer) {
    if (!this.canSave(true)) return;
    localStorage.setItem(this.backupDataKey(this.currentSlot, backupSlot), GameSaveSerializer.serialize(player));
    this.lastBackupTimes[backupSlot] = {
      backupTimer,
      date: Date.now(),
    };
    localStorage.setItem(this.backupTimeKey(this.currentSlot), GameSaveSerializer.serialize(this.lastBackupTimes));
  },

  // Does not actually load, but returns an object which is meant to be passed on to loadPlayerObject()
  loadFromBackup(backupSlot) {
    const data = localStorage.getItem(this.backupDataKey(this.currentSlot, backupSlot));
    return GameSaveSerializer.deserialize(data);
  },

  // Check for the amount of time spent offline and perform an immediate backup for the longest applicable slot
  // which has had more than its timer elapse since the last time the game was open and saved
  backupOfflineSlots() {
    const currentTime = Date.now();
    const offlineTimeMs = currentTime - this.lastUpdateOnLoad;
    const offlineSlots = AutoBackupSlots
      .filter(slot => slot.type === BACKUP_SLOT_TYPE.OFFLINE)
      .sort((a, b) => b.interval - a.interval);
    for (const backupInfo of offlineSlots) {
      if (offlineTimeMs > 1000 * backupInfo.interval) {
        this.saveToBackup(backupInfo.id, player.backupTimer);
        break;
      }
    }
  },

  backupOnlineSlots(slotsToBackup) {
    const currentTime = player.backupTimer;
    for (const slot of slotsToBackup) this.saveToBackup(slot, currentTime);
  },

  // Loads in all the data from previous backup times in localStorage
  loadBackupTimes() {
    this.lastBackupTimes = GameSaveSerializer.deserialize(localStorage.getItem(this.backupTimeKey(this.currentSlot)));
    if (!this.lastBackupTimes) this.lastBackupTimes = {};
    for (const backupInfo of AutoBackupSlots) {
      const key = backupInfo.id;
      if (!this.lastBackupTimes[key]) {
        this.lastBackupTimes[key] = {
          backupTimer: 0,
          date: 0,
        };
      }
    }
  },

  // This is checked in the checkEverySecond game interval. Determining which slots to save has a 800ms grace time to
  // account for delays occurring from the saving operation itself; without this, the timer slips backwards by a second
  // every time it saves
  tryOnlineBackups() {
    const toBackup = [];
    for (const backupInfo of AutoBackupSlots.filter(slot => slot.type === BACKUP_SLOT_TYPE.ONLINE)) {
      const id = backupInfo.id;
      const timeSinceLast = player.backupTimer - (this.lastBackupTimes[id]?.backupTimer ?? 0);
      if (1000 * backupInfo.interval - timeSinceLast <= 800) toBackup.push(id);
    }
    this.backupOnlineSlots(toBackup);
  },

  // Set the next backup time, but make sure to skip forward an appropriate amount if a load or import happened,
  // since these may cause the backup timer to be significantly behind
  resetBackupTimer() {
    const latestBackupTime = Object.values(this.lastBackupTimes).map(t => t && t.backupTimer).max();
    player.backupTimer = Math.max(this.oldBackupTimer, player.backupTimer, latestBackupTime);
  },

  // Saves the current game state to the first reserve slot it finds
  saveToReserveSlot() {
    const targetSlot = AutoBackupSlots.find(slot => slot.type === BACKUP_SLOT_TYPE.RESERVE).id;
    this.saveToBackup(targetSlot, player.backupTimer);
  },

  export() {
    copyToClipboard(this.exportModifiedSave());
    GameUI.notify.info("已将当前存档导出到剪贴板");
  },

  get exportDateString() {
    const dateObj = new Date();
    const y = dateObj.getFullYear();
    const m = dateObj.getMonth() + 1;
    const d = dateObj.getDate();
    return `${y}-${m}-${d}`;
  },

  exportAsFile() {
    if (!this.canSave()) return;
    player.options.exportedFileCount++;
    this.save(true);
    const saveFileName = player.options.saveFileName ? ` - ${player.options.saveFileName},` : "";
    const save = this.exportModifiedSave();
    download(
      `AD Save, Slot ${GameStorage.currentSlot + 1}${saveFileName} #${player.options.exportedFileCount} \
(${this.exportDateString}).txt`, save);
    GameUI.notify.info("成功将文件下载到你的设备上");
  },

  exportBackupsAsFile() {
    player.options.exportedFileCount++;
    const backupData = {};
    for (const id of AutoBackupSlots.map(slot => slot.id)) {
      const backup = this.loadFromBackup(id);
      if (backup) backupData[id] = backup;
    }
    backupData.time = GameSaveSerializer.deserialize(localStorage.getItem(this.backupTimeKey(this.currentSlot)));
    download(
      `AD Save Backups, Slot ${GameStorage.currentSlot + 1} #${player.options.exportedFileCount} \
(${this.exportDateString}).txt`, GameSaveSerializer.serialize(backupData));
    GameUI.notify.info("存档备份文件已成功下载至你的电脑");
  },

  importBackupsFromFile(importText) {
    const backupData = GameSaveSerializer.deserialize(importText);
    localStorage.setItem(this.backupTimeKey(this.currentSlot), GameSaveSerializer.serialize(backupData.time));
    for (const backupKey of Object.keys(backupData)) {
      if (backupKey === "time") continue;
      const id = Number(backupKey);
      const storageKey = this.backupDataKey(this.currentSlot, id);
      localStorage.setItem(storageKey, GameSaveSerializer.serialize(backupData[backupKey]));
      this.backupTimeData[id] = {
        backupTimer: backupData.time[id].backupTimer,
        date: backupData.time[id].date,
      };
    }
    this.resetBackupTimer();
    GameUI.notify.info("存档备份文件已成功从文件导入。");
  },

  // There are a couple props which may need to export with different values, so we handle that here
  exportModifiedSave() {
    // Speedrun segmented is exported as true
    const segmented = player.speedrun.isSegmented;
    Speedrun.setSegmented(true);

    // Restore the live flag even when serialization fails.
    try {
      return GameSaveSerializer.serialize(player);
    } finally {
      Speedrun.setSegmented(segmented);
    }
  },

  hardReset(saveImmediately = true) {
    if (!this.carryoverResetPreparing && !this.recoverCarryoverBeforeLoad()) return;
    this.loadPlayerObject(Player.defaultStart);
    if (saveImmediately) this.save(true);
    Tab.dimensions.antimatter.show();
    Cloud.resetTempState();
  },

  restoreCarryoverReset() {
    const original = GameSaveSerializer.deserialize(this.carryoverResetSnapshot);
    if (!original || this.checkPlayerObject(original) !== "") throw new Error("invalid reset snapshot");
    this.loadPlayerObject(original, { skipOffline: true });
    if (this.carryoverResetEndState) {
      const state = this.carryoverResetEndState;
      GameEnd.removeAdditionalEnd = state.removeAdditionalEnd;
      GameEnd.additionalEnd = state.additionalEnd;
      GameEnd.creditsClosed = state.creditsClosed;
      GameEnd.creditsEverClosed = state.creditsEverClosed;
      GlyphAppearanceHandler.chosenFromModal = state.chosenFromModal;
    }
    this.carryoverResetBlocked = false;
    this.carryoverResetSnapshot = undefined;
    this.carryoverResetEndState = undefined;
  },

  // 新档和所有携带数据一起提交；失败后先恢复事务前的内存玩家。
  commitCarryoverReset(prepare) {
    if (this.carryoverResetBlocked) return false;
    this.carryoverResetBlocked = true;
    try {
      this.carryoverResetSnapshot = GameSaveSerializer.serialize(player);
      this.carryoverResetEndState = {
        additionalEnd: GameEnd.additionalEnd, removeAdditionalEnd: GameEnd.removeAdditionalEnd,
        creditsClosed: GameEnd.creditsClosed, creditsEverClosed: GameEnd.creditsEverClosed,
        chosenFromModal: GlyphAppearanceHandler.chosenFromModal
      };
    } catch {
      this.carryoverResetBlocked = false;
      this.carryoverResetSnapshot = undefined;
      GameUI.notify.error("无法备份当前游戏，新游戏未开始。", 10000);
      return false;
    }
    try {
      this.carryoverResetPreparing = true;
      try {
        prepare();
      } finally {
        this.carryoverResetPreparing = false;
      }
      this.carryoverResetBlocked = false;
      if (!this.save(true)) throw new Error("save unavailable");
      this.carryoverResetSnapshot = undefined;
      this.carryoverResetEndState = undefined;
      return true;
    } catch {
      this.carryoverResetBlocked = true;
      try {
        this.restoreCarryoverReset();
        GameUI.notify.error("新游戏存档失败，已恢复重置前的游戏；请检查存储后重试。", 10000);
      } catch {
        GameUI.notify.error("新游戏存档失败且恢复未完成，保存已暂停；请重试切换存档。", 10000);
      }
      return false;
    }
  },

  loadPlayerObject(playerObject, { skipOffline = false } = {}) {
    // 避免旧导入的延迟同步作用于另一个玩家。
    this.pendingImportSteamSync = undefined;
    this.saved = 0;

    const checkString = this.checkPlayerObject(playerObject);
    if (playerObject === Player.defaultStart || checkString !== "") {
      if (DEV && checkString !== "") {
        // eslint-disable-next-line no-console
        console.log(`存档文件无效并已重置——${checkString}`);
      }
      player = deepmergeAll([{}, Player.defaultStart]);
      player.records.gameCreatedTime = Date.now();
      player.lastUpdate = Date.now();
      if (DEV) {
        devMigrations.setLatestTestVersion(player);
      }
    } else {
      // We want to support importing from versions much older than the newest pre-reality version, but we also want
      // to support in-dev versions so we don't lose access to the large bank of in-dev saves we've accumulated. As
      // a result, we need to be careful with what order we apply the dev/live migrations and the deepmerge with the
      // default player object to fill in missing props.

      // For pre-Reality versions, we additionally need to fire off an event to ensure certain achievements and
      // notifications trigger properly. Missing props are filled in at this step via deepmerge
      const isPreviousVersionSave = playerObject.version < migrations.firstRealityMigration;
      player = migrations.patchPreReality(playerObject);
      if (isPreviousVersionSave) {
        if (DEV) devMigrations.setLatestTestVersion(player);
        EventHub.dispatch(GAME_EVENT.SAVE_CONVERTED_FROM_PREVIOUS_VERSION);
      }

      // All dev migrations are applied in-place, mutating the player object. Note that since we only want to apply dev
      // migrations in a dev environment, this means that test saves may fail to migrate on the live version
      if (DEV && player.options.testVersion !== undefined) {
        devMigrations.patch(player);
      }

      // Post-reality migrations are separated from pre-reality because they need to happen after any dev migrations,
      // which themselves must happen after the deepmerge
      player = migrations.patchPostReality(player);
    }

    this.saves[this.currentSlot] = player;
    this.lastUpdateOnLoad = player.lastUpdate;

    if (DEV) {
      guardFromNaNValues(player);
    }

    ui.view.news = player.options.news.enabled;
    ui.view.newUI = player.options.newUI;
    ui.view.tutorialState = player.tutorialState;
    ui.view.tutorialActive = player.tutorialActive;

    ECTimeStudyState.invalidateCachedRequirements();
    recalculateAllGlyphs();
    checkPerkValidity();
    V.updateTotalRunUnlocks();
    Enslaved.boostReality = false;
    GameEnd.additionalEnd = 0;
    Theme.set(Theme.currentName());
    Glyphs.unseen = [];
    Glyphs.unequipped = [];
    Notations.find(player.options.notation).setAsCurrent(true);
    ADNotations.Settings.exponentCommas.min = 10 ** player.options.notationDigits.comma;
    ADNotations.Settings.exponentCommas.max = 10 ** player.options.notationDigits.notation;

    EventHub.dispatch(GAME_EVENT.GAME_LOAD);
    AutomatorBackend.initializeFromSave();
    Lazy.invalidateAll();

    // 切槽前的事务回滚只恢复原槽，随即加载目标槽；不能为原槽启动异步补算或延迟提示。
    if (skipOffline) {
      this.postLoadStuff();
      return;
    }

    const rawDiff = Date.now() - player.lastUpdate;
    // We set offlineEnabled externally on importing or loading a backup; otherwise this is just a local load
    const simulateOffline = this.offlineEnabled ?? player.options.offlineProgress;
    if (simulateOffline && !Speedrun.isPausedAtStart()) {
      if (!this.simulateOfflineGap(rawDiff)) this.postLoadStuff();
    } else {
      // Try to unlock "Don't you dare sleep" (usually this check only happens
      // during a game tick, which makes the achievement impossible to get
      // with offline progress off)
      if (!Speedrun.isPausedAtStart()) Achievement(35).tryUnlock();
      player.lastUpdate = Date.now();
      this.postLoadStuff();
    }

    // 2-week threshold for showing the catchup modal. We want to show this even if offline progress is disabled
    // because its presence and usefulness is tied to what the player experiences, not the game. setTimeout seems to be
    // the only way to get this to display, as it won't display even if called after init() entirely nor is it getting
    // actively hidden by Modal.hideAll(), so delaying it asynchronously gets past whatever is causing it to not appear.
    // Delay time is relatively long to make it more likely to work on much slower computers.
    if (rawDiff > 1000 * 86400 * 14) {
      if (["S4", "S9"].includes(Theme.current().name)) Theme.set("Normal");
      // Looks like the game takes too long to load so we need to setTimeout else it doesn't check for the notation.
      setTimeout(() => {
        if (Notations.current.isPainful) Notation.mixedScientific.setAsCurrent();
      }, 2500);
      setTimeout(() => Modal.catchup.show(rawDiff), 5000);
    }
  },
  simulateOfflineGap(elapsedMs, resumeWallTime) {
    let remainingMs = Math.max(0, elapsedMs);
    let mode = offlineSimulationMode(remainingMs);
    if (resumeWallTime !== undefined && mode === OFFLINE_SIMULATION_MODE.NEXT_TICK) return false;
    if (!Number.isFinite(remainingMs)) return false;
    player.speedrun.offlineTimeUsed += remainingMs;
    if (remainingMs > 5 * 60 * 1000 && player.celestials.enslaved.autoStoreReal) {
      remainingMs = Enslaved.autoStoreRealTime(remainingMs);
      mode = offlineSimulationMode(remainingMs);
    }
    if (mode === OFFLINE_SIMULATION_MODE.NEXT_TICK) return false;
    // 无名氏已经把存储的部分记入 lastUpdate。客户端的模拟使用显式时间步；
    // 在模拟剩余部分之前把锚点设到当前墙钟，防止随后再次补算。
    if (resumeWallTime !== undefined) player.lastUpdate = resumeWallTime;
    simulateTime(remainingMs / 1000, false, mode === OFFLINE_SIMULATION_MODE.FAST);
    return true;
  },
  resumeClientAfterBackground() {
    // 不能重启被已有离线模拟、扩增现实或错误处理主动停掉的主循环。
    if (!GameIntervals.gameLoop.isRequested) return;
    const now = Date.now();
    const elapsed = now - player.lastUpdate;
    if (elapsed <= 0 || !player.options.offlineProgress || player.options.gamePaused ||
        Speedrun.isPausedAtStart() || GameEnd.creditsEverClosed) {
      player.lastUpdate = now;
      return;
    }
    // 短间隔由下一次普通更新消费；长间隔走与读取存档相同的离线逻辑。
    this.simulateOfflineGap(elapsed, now);
  },
  postLoadStuff() {
    // This is called from simulateTime, if that's called; otherwise, it gets called
    // manually above
    GameIntervals.restart();
    GameStorage.ignoreBackupTimer = false;
    Enslaved.nextTickDiff = player.options.updateRate;
    // The condition for this secret achievement is only checked when the player is actively storing real time, either
    // when online or simulating time. When only storing offline, the condition is never actually entered in the
    // gameLoop due to the option technically being false, so we need to check it on-load too.
    if (player.celestials.enslaved.storedReal > (24 * 60 * 60 * 1000)) SecretAchievement(46).unlock();
    GameUI.update();

    for (const resource of AlchemyResources.all) {
      resource.before = resource.amount;
    }
  }
};

function download(filename, text) {
  const pom = document.createElement("a");
  pom.setAttribute("href", `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`);
  pom.setAttribute("download", filename);

  if (document.createEvent) {
    const event = document.createEvent("MouseEvents");
    event.initEvent("click", true, true);
    pom.dispatchEvent(event);
  } else {
    pom.click();
  }
}
