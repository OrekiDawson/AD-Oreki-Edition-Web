/**
 * 客户端后台切换和页面退出的保存检查点。使用同步的生产保存入口，
 * 不暂停游戏、不推进离线时间，也不在进度模拟中覆盖原存档。
 */
export function installClientCheckpoint({
  documentTarget = globalThis.document,
  pageTarget = globalThis.window,
  getStorage = () => globalThis.GameStorage,
  gameIsRunning = () => globalThis.GameIntervals?.gameLoop?.isStarted === true,
  onSaveError = error => console.warn("客户端后台检查点未保存；保留现有存档", error),
} = {}) {
  let savedWhileHidden = false;

  function checkpoint() {
    if (savedWhileHidden || !gameIsRunning()) return;
    const storage = getStorage();
    try {
      if (!storage?.canSave() || storage.save() === false) return;
    } catch (error) {
      onSaveError(error);
      return;
    }
    savedWhileHidden = true;
  }

  function resetWhenVisible() {
    if (documentTarget.visibilityState === "visible") savedWhileHidden = false;
  }

  function onVisibilityChange() {
    if (documentTarget.visibilityState === "hidden") checkpoint();
    else resetWhenVisible();
  }

  documentTarget.addEventListener("visibilitychange", onVisibilityChange);
  pageTarget.addEventListener("pagehide", checkpoint);
  pageTarget.addEventListener("pageshow", resetWhenVisible);
  return () => {
    documentTarget.removeEventListener("visibilitychange", onVisibilityChange);
    pageTarget.removeEventListener("pagehide", checkpoint);
    pageTarget.removeEventListener("pageshow", resetWhenVisible);
  };
}
