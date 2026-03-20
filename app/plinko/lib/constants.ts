// Plinko 游戏常量配置

// 风险等级枚举
export enum RiskLevel {
  Lightning = 0,  // 闪电模式
  Low = 1,        // 低风险
  Medium = 2,     // 中风险
  High = 3        // 高风险
}

// 画布配置
export const CANVAS_CONFIG = {
  width: 700,
  height: 600,
  backgroundColor: 0x1C1E21, // 更接近设计稿的深色背景
  resolution: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 2, 2) : 2,
  autoDensity: true,
  antialias: true
};

// 行数配置
export const ROWS_CONFIG = {
  min: 8,
  max: 16,
  step: 1,
  default: 10,
  lightningFixed: 16
};

// 钉子配置
export const PIN_CONFIG = {
  size: 16,  // 匹配 SVG 的 16x16 尺寸
  scale: 1
};

// 球体配置
export const BALL_CONFIG = {
  size: 20,
  speed: 1,
  consume: 1
};

// 目标槽配置
export const TARGET_CONFIG = {
  width: 109
};

// 赔付表
export const PAYOUT_TABLE: Record<number, Record<number, number[]>> = {
  // 低风险
  1: {
    8: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
    9: [5.6, 2, 1.6, 1, 0.7, 0.7, 1, 1.6, 2, 5.6],
    10: [8.9, 3, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 3, 8.9],
    11: [8.4, 3, 1.9, 1.3, 1, 0.7, 0.7, 1, 1.3, 1.9, 3, 8.4],
    12: [10, 3, 1.6, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 1.6, 3, 10],
    13: [8.1, 4, 3, 1.9, 1.2, 0.9, 0.7, 0.7, 0.9, 1.2, 1.9, 3, 4, 8.1],
    14: [7.1, 4, 1.9, 1.4, 1.3, 1.1, 1, 0.5, 1, 1.1, 1.3, 1.4, 1.9, 4, 7.1],
    15: [15, 8, 3, 2, 1.5, 1.1, 1, 0.7, 0.7, 1, 1.1, 1.5, 2, 3, 8, 15],
    16: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16]
  },
  
  // 中风险
  2: {
    8: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
    9: [18, 4, 1.7, 0.9, 0.5, 0.5, 0.9, 1.7, 4, 18],
    10: [22, 5, 2, 1.4, 0.6, 0.4, 0.6, 1.4, 2, 5, 22],
    11: [24, 6, 3, 1.8, 0.7, 0.5, 0.5, 0.7, 1.8, 3, 6, 24],
    12: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
    13: [43, 13, 6, 3, 1.3, 0.7, 0.4, 0.4, 0.7, 1.3, 3, 6, 13, 43],
    14: [58, 15, 7, 4, 1.9, 1, 0.5, 0.2, 0.5, 1, 1.9, 4, 7, 15, 58],
    15: [88, 18, 11, 5, 3, 1.3, 0.5, 0.3, 0.3, 0.5, 1.3, 3, 5, 11, 18, 88],
    16: [110, 41, 10, 5, 3, 1.5, 1, 0.5, 0.3, 0.5, 1, 1.5, 3, 5, 10, 41, 110]
  },
  
  // 高风险
  3: {
    8: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
    9: [43, 7, 2, 0.6, 0.2, 0.2, 0.6, 2, 7, 43],
    10: [76, 10, 3, 0.9, 0.3, 0.2, 0.3, 0.9, 3, 10, 76],
    11: [120, 14, 5.2, 1.4, 0.4, 0.2, 0.2, 0.4, 1.4, 5.2, 14, 120],
    12: [170, 24, 8.1, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 8.1, 24, 170],
    13: [260, 37, 11, 4, 1, 0.2, 0.2, 0.2, 0.2, 1, 4, 11, 37, 260],
    14: [420, 56, 18, 5, 1.9, 0.3, 0.2, 0.2, 0.2, 0.3, 1.9, 5, 18, 56, 420],
    15: [620, 83, 27, 8, 3, 0.5, 0.2, 0.2, 0.2, 0.2, 0.5, 3, 8, 27, 83, 620],
    16: [1000, 130, 26, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 26, 130, 1000]
  }
};

// 计算概率（二项分布）
export function calculateProbability(rows: number, slot: number): number {
  const n = rows;
  const k = slot;
  const p = 0.5;
  
  function factorial(num: number): number {
    if (num <= 1) return 1;
    return num * factorial(num - 1);
  }
  
  const coefficient = factorial(n) / (factorial(k) * factorial(n - k));
  return coefficient * Math.pow(p, n);
}

// 根据赔付倍数获取颜色配置
export function getColorForPayout(payout: number) {
  if (payout >= 10) {
    // 紫色 - 高赔付
    return 0x8B5CF6;
  } else if (payout >= 5) {
    // 红色 - 中高赔付
    return 0xEF4444;
  } else if (payout >= 2) {
    // 黄色/橙色 - 中等赔付
    return 0xF59E0B;
  } else if (payout >= 1) {
    // 白色 - 低赔付
    return 0xE5E7EB;
  } else {
    // 灰色 - 很低赔付
    return 0x6B7280;
  }
}

// 根据位置获取颜色配置（保留兼容性）
export function getColorForPosition(position: number, totalSlots: number) {
  const edgeThreshold = totalSlots < 14 ? [1, 2] : totalSlots < 17 ? [1, 3] : [2, 3];
  const [edge1, edge2] = edgeThreshold;
  
  if (position < edge1 || position >= totalSlots - edge1) {
    return {
      color: 0x8B5CF6, // 紫色
      sound: 'high'
    };
  }
  
  if ((position >= edge1 && position < edge1 + edge2) || 
      position >= totalSlots - edge2 - edge1) {
    return {
      color: 0xF59E0B, // 橙黄色
      sound: 'medium'
    };
  }
  
  return {
    color: 0x6B7280, // 灰色
    sound: 'low'
  };
}
