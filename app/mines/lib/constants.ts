// 格子状态枚举（对应分析报告中的 Xe 枚举）
export enum CellState {
  Initial = 0,         // 初始未翻开状态
  Mine = 1,            // 踩到地雷（触发爆炸动画）
  Gem = 2,             // 成功翻出宝石
  UnselectedMine = 3,  // 游戏结束后，显示玩家未触及的地雷
  UnselectedGem = 4,   // 游戏结束后，显示玩家未触及的宝石
  Selected = 5,        // 自动模式下被玩家预选的格子
}

// 游戏状态流转（PlayState）
export enum PlayState {
  Pending = "pending",       // 等待下注
  Playing = "playing",       // 游戏进行中，可翻格子
  Guessing = "guessing",     // 等待服务器返回翻格结果（本地模拟）
  Cashouting = "cashouting", // 主动 Cashout 中
  End = "end",               // 游戏结束
}

// 游戏模式
export enum GameMode {
  Manual = "manual", // 手动模式
  Auto = "auto",     // 自动模式（预选格子）
}

export const GRID_SIZE = 25; // 5×5 = 25 个格子
export const RTP = 0.98;     // 返还率 98%
export const MIN_MINES = 1;
export const MAX_MINES = 24;
