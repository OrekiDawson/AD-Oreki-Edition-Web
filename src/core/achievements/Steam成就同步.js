// 等待整批原生请求结束，避免单项失败后与仍在途的请求重叠重试。
export function waitForSteamAchievements(requests) {
  return Promise.allSettled(requests).then(results => {
    const failure = results.find(result => result.status === "rejected");
    if (failure) throw failure.reason;
  });
}
