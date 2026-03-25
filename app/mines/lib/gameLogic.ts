import { RTP, GRID_SIZE } from "./constants";

/**
 * 随机生成地雷位置（不重复的 1~25）
 * Fisher-Yates 洗牌后取前 N 个
 */
export function generateMines(minesCount: number): number[] {
  const all = Array.from({ length: GRID_SIZE }, (_, i) => i + 1);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, minesCount);
}

/**
 * 计算翻出 k 颗宝石后的赔率
 * 公式：odds(k) = RTP × ∏(i=0→k-1) [ (25-i) / (25-minesCount-i) ]
 *
 * k=0: 1.0（用于 cashout 基准显示）
 * k=1: 25/(25-m) × RTP
 * k=2: 25×24 / [(25-m)(24-m)] × RTP
 */
export function calcOdds(revealedGems: number, minesCount: number): number {
  if (revealedGems === 0) return 1.0;
  let odds = RTP;
  for (let i = 0; i < revealedGems; i++) {
    odds *= (25 - i) / (25 - minesCount - i);
  }
  return odds;
}

/**
 * 翻出下一格宝石后的预期赔率（预览用）
 * 基于报告公式：nextOdds = (25 - revealedGems) / (25 - minesCount - revealedGems) × currentOdds
 */
export function calcNextOdds(
  currentOdds: number,
  revealedGems: number,
  minesCount: number
): number {
  const remaining = 25 - minesCount - revealedGems;
  if (remaining <= 0) return currentOdds;
  return (currentOdds * (25 - revealedGems)) / remaining;
}

/**
 * 随机选一个未翻开的格子（Pick a Tile Randomly）
 * 对应报告 4.4 章节逻辑
 */
export function pickRandomTile(existingFields: number[]): number {
  let idx = -1;
  const available = Array.from({ length: GRID_SIZE }, (_, i) => i + 1).filter(
    (n) => !existingFields.includes(n)
  );
  if (available.length === 0) return -1;
  idx = available[Math.floor(Math.random() * available.length)];
  return idx;
}

/**
 * 计算当前可 Cashout 的金额
 */
export function calcCashoutAmount(betAmount: number, odds: number): number {
  return betAmount * odds;
}

/**
 * 安全格子总数
 */
export function safeCount(minesCount: number): number {
  return GRID_SIZE - minesCount;
}
