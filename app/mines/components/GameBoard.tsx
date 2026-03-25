"use client";

import GridCell from "./GridCell";
import { CellState, PlayState } from "../lib/constants";

export interface GridData {
  index: number; // 1~25
  state: CellState;
}

interface GameBoardProps {
  grids: GridData[];
  playState: PlayState;
  onReveal: (index: number) => void;
  autoSelectedCells?: number[]; // 自动模式预选格子
}

export default function GameBoard({
  grids,
  playState,
  onReveal,
  autoSelectedCells = [],
}: GameBoardProps) {
  const isClickable =
    playState === PlayState.Playing || playState === PlayState.Pending;

  return (
    <div className="flex flex-col items-center gap-3">
      {/* 棋盘 5×5 */}
      <div
        className="grid gap-2 w-full"
        style={{ gridTemplateColumns: "repeat(5, 1fr)" }}
      >
        {grids.map((cell) => (
          <GridCell
            key={cell.index}
            index={cell.index}
            state={cell.state}
            isAutoSelected={autoSelectedCells.includes(cell.index)}
            onClick={() => onReveal(cell.index)}
            disabled={
              !isClickable ||
              playState === PlayState.Guessing ||
              (cell.state !== CellState.Initial &&
                cell.state !== CellState.Selected)
            }
          />
        ))}
      </div>

      {/* 底部状态提示 */}
      {playState === PlayState.End && (
        <div className="mt-2 text-sm text-[#8a9aaa] animate-fade-in">
          游戏结束 — 点击「新一局」重新开始
        </div>
      )}
    </div>
  );
}
