export const END_STATE_MARKERS = {
  // Tab zalgoification starts as soon as endState > 0
  GAME_END: 1,
  TAB_START_HIDE: 1.5,
  INTERACTIVITY_DISABLED: 2.5,
  FADE_AWAY: 2.5,
  END_NUMBERS: 2.8,
  SAVE_DISABLED: 4,
  CREDITS_START: 4.5,
  SHOW_NEW_GAME: 13.5,
  SPECTATE_GAME: 13.9,
  // The song is 3:04 and the credits increment by 1 every 20 seconds. Needs changing if the song is changed.
  SONG_END: 13.7,
  CREDITS_END: 14.5,
};

// 终局进度沿用冻结上游的判据，避免将早期反物质增长误记为原版通关。
export const GameEnd = {
  get originalEndProgress() {
    return Math.max((Math.log10(player.celestials.pelle.records.totalAntimatter.plus(1).log10() + 1) -
        8.7) / (Math.log10(9e15) - 8.7), 0);
  },
  get hasReachedOriginalEnd() {
    return this.originalEndProgress >= END_STATE_MARKERS.GAME_END;
  },
  get endState() {
    if (this.removeAdditionalEnd) return this.additionalEnd;
    // 旧存档可能已进入片尾；保留既有标记并允许其继续，不修改完成次数。
    if (player.isGameEnd) return END_STATE_MARKERS.GAME_END + this.additionalEnd;
    // 游戏进度过线后，交互禁用和片尾只能由动画推进，不能被单拍产量跳过。
    return Math.min(this.originalEndProgress, END_STATE_MARKERS.GAME_END) + this.additionalEnd;
  },

  _additionalEnd: 0,
  get additionalEnd() {
    return (player.isGameEnd || this.removeAdditionalEnd) ? this._additionalEnd : 0;
  },
  set additionalEnd(x) {
    this._additionalEnd = (player.isGameEnd || this.removeAdditionalEnd) ? x : 0;
  },

  removeAdditionalEnd: false,

  creditsClosed: false,
  creditsEverClosed: false,
  _failedSavePlayer: null,
  _retrySaveAt: 0,

  gameLoop(diff) {
    if (this.removeAdditionalEnd) {
      this.additionalEnd -= Math.min(diff / 200, 0.5);
      if (this.additionalEnd < 4) {
        this.additionalEnd = 0;
        this.removeAdditionalEnd = false;
      }
    }
    if (!this.removeAdditionalEnd && this.endState >= END_STATE_MARKERS.GAME_END &&
        ui.$viewModel.modal.progressBar === undefined) {
      if (!player.isGameEnd) {
        // 选择符文或其他存档门禁解除后再结算，避免置位后静默丢失存档且不再重试。
        if (!GameStorage.canSave()) return;
        if (this._failedSavePlayer === player && Date.now() < this._retrySaveAt) return;
        player.isGameEnd = true;
        // 保存已通关状态，再进入逐步禁用交互及保存的结束动画。
        try {
          GameStorage.save(true);
          this._failedSavePlayer = null;
          this._retrySaveAt = 0;
        } catch {
          player.isGameEnd = false;
          this._failedSavePlayer = player;
          this._retrySaveAt = Date.now() + 30000;
          GameUI.notify.error("终局存档失败，请检查浏览器存储空间；游戏会稍后重试。", 10000);
          return;
        }
      }
      this.additionalEnd += Math.min(diff / 1000 / 20, 0.1);
    }
  }
};
