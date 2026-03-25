"use client";

import { CellState } from "../lib/constants";

interface GridCellProps {
  index: number;
  state: CellState;
  onClick: () => void;
  disabled: boolean;
  isAutoSelected?: boolean;
}

// 宝石 SVG
const GemIcon = ({ dim = false }: { dim?: boolean }) => (
  <svg
    viewBox="0 0 48 48"
    className={`w-8 h-8 transition-all duration-300 ${dim ? "opacity-40" : ""}`}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <polygon
      points="24,4 44,18 38,44 10,44 4,18"
      fill={dim ? "#1a4a2a" : "#00e701"}
      stroke={dim ? "#0d2e18" : "#00ff00"}
      strokeWidth="1.5"
    />
    <polygon
      points="24,4 36,18 24,14"
      fill={dim ? "#155228" : "#80ffb0"}
      opacity="0.7"
    />
    <polygon
      points="4,18 24,14 10,44"
      fill={dim ? "#0d3318" : "#00c050"}
      opacity="0.8"
    />
    <polygon
      points="44,18 38,44 24,14"
      fill={dim ? "#0d3318" : "#00c050"}
      opacity="0.6"
    />
    <polygon
      points="24,14 38,44 10,44"
      fill={dim ? "#0a2010" : "#007a30"}
      opacity="0.9"
    />
  </svg>
);

// 地雷 SVG
const MineIcon = ({ dim = false }: { dim?: boolean }) => (
  <svg
    viewBox="0 0 48 48"
    className={`w-8 h-8 transition-all duration-300 ${dim ? "opacity-40" : ""}`}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* 刺 */}
    {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
      <line
        key={i}
        x1="24"
        y1="24"
        x2={24 + 18 * Math.cos((angle * Math.PI) / 180)}
        y2={24 + 18 * Math.sin((angle * Math.PI) / 180)}
        stroke={dim ? "#7a2020" : "#ff4e4e"}
        strokeWidth="3"
        strokeLinecap="round"
      />
    ))}
    {/* 主体 */}
    <circle cx="24" cy="24" r="11" fill={dim ? "#5a1a1a" : "#cc0000"} />
    <circle cx="24" cy="24" r="11" stroke={dim ? "#7a2020" : "#ff4e4e"} strokeWidth="1.5" />
    {/* 高光 */}
    <circle cx="20" cy="20" r="3" fill={dim ? "#7a3030" : "#ff9999"} opacity="0.5" />
  </svg>
);

// 预选标记（自动模式）
const SelectIcon = () => (
  <div className="w-5 h-5 rounded-full border-2 border-yellow-400 bg-yellow-400/20 flex items-center justify-center">
    <div className="w-2 h-2 rounded-full bg-yellow-400" />
  </div>
);

export default function GridCell({
  state,
  onClick,
  disabled,
  isAutoSelected,
}: GridCellProps) {
  const isInitial = state === CellState.Initial;
  const isGem = state === CellState.Gem;
  const isMine = state === CellState.Mine;
  const isUnselectedMine = state === CellState.UnselectedMine;
  const isUnselectedGem = state === CellState.UnselectedGem;
  const isSelected = state === CellState.Selected || isAutoSelected;

  const getCellStyle = (): string => {
    const base =
      "relative w-full aspect-square rounded-xl flex items-center justify-center select-none transition-all duration-300 ";

    if (isGem) {
      return (
        base +
        "bg-[#0d2f1a] border-2 border-[#00e701] shadow-[0_0_20px_rgba(0,231,1,0.45),inset_0_0_10px_rgba(0,231,1,0.1)] animate-gem-reveal"
      );
    }
    if (isMine) {
      return (
        base +
        "bg-[#2e0d0d] border-2 border-[#ff4e4e] shadow-[0_0_20px_rgba(255,78,78,0.5),inset_0_0_10px_rgba(255,78,78,0.1)] animate-mine-explode"
      );
    }
    if (isUnselectedMine) {
      return base + "bg-[#1a0d0d] border border-[#7a2020] opacity-70";
    }
    if (isUnselectedGem) {
      return base + "bg-[#0d1a0d] border border-[#1a5e1a] opacity-60";
    }
    if (isSelected) {
      return (
        base +
        "bg-[#1e2a1a] border-2 border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.3)]"
      );
    }

    // Initial / default
    if (disabled) {
      return (
        base + "bg-[#1a2c38] border border-[#243d4d] cursor-not-allowed opacity-60"
      );
    }
    return (
      base +
      "bg-[#1a2c38] border border-[#2d4f63] cursor-pointer " +
      "hover:bg-[#1e3444] hover:border-[#3d8fa0] hover:shadow-[0_0_14px_rgba(0,180,200,0.2)] " +
      "active:scale-95"
    );
  };

  return (
    <button
      className={getCellStyle()}
      onClick={isInitial || isSelected ? onClick : undefined}
      disabled={disabled || (!isInitial && !isSelected)}
      aria-label={`格子 状态:${state}`}
    >
      {/* 格子内容 */}
      {(isGem) && <GemIcon />}
      {(isUnselectedGem) && <GemIcon dim />}
      {(isMine) && <MineIcon />}
      {(isUnselectedMine) && <MineIcon dim />}
      {(isSelected && !isGem && !isMine) && <SelectIcon />}

      {/* 初始格子上的序号（可选展示，方便调试时关闭） */}
      {isInitial && (
        <span className="text-[#2d4f63] text-xs font-mono select-none pointer-events-none" />
      )}

      {/* 翻格动画覆盖层 */}
      {(isGem || isMine) && (
        <div className="absolute inset-0 rounded-xl pointer-events-none overflow-hidden">
          <div
            className={`absolute inset-0 rounded-xl ${
              isGem
                ? "bg-[radial-gradient(circle_at_50%_50%,rgba(0,231,1,0.15),transparent_70%)]"
                : "bg-[radial-gradient(circle_at_50%_50%,rgba(255,78,78,0.15),transparent_70%)]"
            }`}
          />
        </div>
      )}
    </button>
  );
}
