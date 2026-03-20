/**
 * Double 游戏常量配置
 */

// 色块数组序列 (0-14)
export const COLOR_SEQUENCE = [
  1, 14, 2, 13, 3, 12, 4, 0, 11, 5, 10, 6, 9, 7, 8,
];

// 色块类型枚举
export enum ColorType {
  RED = "red",
  BLACK = "black",
  WHITE = "white",
}

// 赔率配置
export const PAYOUTS = {
  red: 2,
  white: 14,
  black: 2,
} as const;

// 游戏状态枚举
export enum GameStatus {
  CONNECTION = 0,
  START = 1,
  PROGRESS = 2,
  ENDED = 3,
  STOP = 4,
  SETTLE = 5,
}

// 根据色块值获取颜色类型
export function getColorType(value: number): ColorType {
  if (value === 0) return ColorType.WHITE;
  if (value > 7) return ColorType.BLACK;
  return ColorType.RED;
}

// 获取色块背景颜色类
export function getColorClass(
  value: number,
  size?: "small" | "normal" | "large"
): string {
  const type = getColorType(value);
  const shadow =
    size === "small"
      ? "inset-shadow-[0_-2px_0_rgba(0,0,0,0.25)]"
      : "inset-shadow-[0_-6px_0_rgba(0,0,0,0.25)]";
  switch (type) {
    case ColorType.RED:
      return "bg-[#FF3E3E] " + shadow;
    case ColorType.BLACK:
      return "bg-white/20 " + shadow;
    case ColorType.WHITE:
      return "bg-[#ABFD2B] " + shadow;
  }
}

// 创建色块位置映射
export function createColorPositionMap(): Map<number, number> {
  const map = new Map<number, number>();
  COLOR_SEQUENCE.forEach((value, index) => {
    map.set(value, index);
  });
  return map;
}

export function getColorIcon(value: number): string {
  const type = getColorType(value);
  switch (type) {
    case ColorType.RED:
      return "/red.png";
    case ColorType.BLACK:
      return "/gray.png";
    case ColorType.WHITE:
      return "/green.png";
  }
}

export function getColorIconByType(type: ColorType): string {
  switch (type) {
    case ColorType.RED:
      return "/red.png";
    case ColorType.WHITE:
      return "/green.png";
    case ColorType.BLACK:
      return "/gray.png";
  }
}