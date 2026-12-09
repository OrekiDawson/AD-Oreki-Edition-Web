import Decimal from "../../modules/break_infinity.js";

/**
 * 首轮普通大坍缩的基础收益。调用方仍负责真实结算、原有效果与向下取整；
 * 本函数只读取状态并返回预览和结算共用的收益，不写入任何资源。
 */
export function preBreakInfinityReward(divisor, { infinities, realities, eternities }, {
  bootstrapRun, inChallenge, doomed,
}) {
  const firstOrdinaryRun = bootstrapRun && realities === 0 && eternities.eq(0) && !inChallenge && !doomed;
  const progression = firstOrdinaryRun ? infinities.pow(3).times(2) : infinities.add(1);
  return new Decimal(308 / divisor).max(progression);
}
