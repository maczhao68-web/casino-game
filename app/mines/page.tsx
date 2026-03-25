"use client";

/**
 * Mines 游戏主页面
 * 复刻自 BCGame Mines98
 * 核心逻辑：5×5 棋盘、PlayState 状态机、赔率递推计算、手动/自动模式
 */

import { useState, useCallback, useEffect, useRef } from "react";
import GameBoard, { GridData } from "./components/GameBoard";
import BetPanel from "./components/BetPanel";
import {
  CellState,
  PlayState,
  GameMode,
} from "./lib/constants";
import {
  generateMines,
  calcOdds,
  pickRandomTile,
  safeCount,
} from "./lib/gameLogic";

// ── 初始化 25 格棋盘 ──────────────────────────────────────────────
const INITIAL_GRIDS: GridData[] = Array.from({ length: 25 }, (_, i) => ({
  index: i + 1,
  state: CellState.Initial,
}));

export default function MinesPage() {
  // ── 游戏状态 ─────────────────────────────────────────────────────
  const [playState, setPlayState] = useState<PlayState>(PlayState.Pending);
  const [gameMode, setGameMode] = useState<GameMode>(GameMode.Manual);
  const [grids, setGrids] = useState<GridData[]>(INITIAL_GRIDS);

  // ── 玩家设置 ─────────────────────────────────────────────────────
  const [balance, setBalance] = useState(1000.0);
  const [betAmount, setBetAmount] = useState(10.0);
  const [minesCount, setMinesCount] = useState(3);

  // ── 当局数据 ─────────────────────────────────────────────────────
  const [minePositions, setMinePositions] = useState<number[]>([]);
  const [revealedFields, setRevealedFields] = useState<number[]>([]);
  const [currentOdds, setCurrentOdds] = useState(1.0);

  // ── 自动模式：预选格子 ────────────────────────────────────────────
  const [autoSelectedCells, setAutoSelectedCells] = useState<number[]>([]);
  const autoQueueRef = useRef<number[]>([]);

  // ── 结果提示 ─────────────────────────────────────────────────────
  const [resultMsg, setResultMsg] = useState<{
    type: "win" | "lose" | null;
    amount: number;
  }>({ type: null, amount: 0 });

  // ── 重置棋盘 ─────────────────────────────────────────────────────
  const resetBoard = useCallback(() => {
    setGrids(INITIAL_GRIDS.map((g) => ({ ...g, state: CellState.Initial })));
    setRevealedFields([]);
    setResultMsg({ type: null, amount: 0 });
  }, []);

  // ── 游戏结束时揭示全部格子 ────────────────────────────────────────
  const revealAllCells = useCallback(
    (
      mines: number[],
      fields: number[],
      hitMineIndex?: number
    ) => {
      setGrids((prev) =>
        prev.map((cell) => {
          if (hitMineIndex === cell.index) return { ...cell, state: CellState.Mine };
          if (mines.includes(cell.index) && cell.index !== hitMineIndex)
            return { ...cell, state: CellState.UnselectedMine };
          if (!mines.includes(cell.index) && fields.includes(cell.index))
            return { ...cell, state: CellState.Gem };
          if (!mines.includes(cell.index) && !fields.includes(cell.index))
            return { ...cell, state: CellState.UnselectedGem };
          return cell;
        })
      );
    },
    []
  );

  // ── 开始游戏（BET） ───────────────────────────────────────────────
  const handleBet = useCallback(() => {
    if (betAmount <= 0 || betAmount > balance) return;

    const mines = generateMines(minesCount);
    setMinePositions(mines);
    setBalance((prev) => prev - betAmount);
    setCurrentOdds(1.0); // 翻出第1颗宝石前赔率=1
    resetBoard();
    setResultMsg({ type: null, amount: 0 });
    setPlayState(PlayState.Playing);

    // 自动模式：把预选队列复制到 ref，然后开始逐格翻
    if (gameMode === GameMode.Auto && autoSelectedCells.length > 0) {
      autoQueueRef.current = [...autoSelectedCells];
      // 延迟一帧让 state 更新，再开始自动翻格
      setTimeout(() => startAutoPlay(mines, [...autoSelectedCells]), 100);
    }
  }, [betAmount, balance, minesCount, resetBoard, gameMode, autoSelectedCells]);

  // ── 自动模式：顺序翻格 ────────────────────────────────────────────
  const startAutoPlay = useCallback(
    (mines: number[], queue: number[]) => {
      let currentFields: number[] = [];
      let odds = 1.0;

      const flipNext = (idx: number, remainingQueue: number[]) => {
        if (idx >= queue.length) return;

        const cellIndex = queue[idx];
        const isMine = mines.includes(cellIndex);
        currentFields = [...currentFields, cellIndex];

        setRevealedFields([...currentFields]);

        if (isMine) {
          // 踩雷
          setGrids((prev) =>
            prev.map((cell) => {
              if (cell.index === cellIndex) return { ...cell, state: CellState.Mine };
              if (mines.includes(cell.index) && cell.index !== cellIndex)
                return { ...cell, state: CellState.UnselectedMine };
              if (!mines.includes(cell.index) && currentFields.includes(cell.index))
                return { ...cell, state: CellState.Gem };
              if (!mines.includes(cell.index) && !currentFields.includes(cell.index))
                return { ...cell, state: CellState.UnselectedGem };
              return cell;
            })
          );
          setResultMsg({ type: "lose", amount: 0 });
          setPlayState(PlayState.End);
          return;
        }

        // 翻出宝石
        const newOdds = calcOdds(currentFields.length, minesCount);
        odds = newOdds;
        setCurrentOdds(newOdds);
        setGrids((prev) =>
          prev.map((cell) =>
            cell.index === cellIndex ? { ...cell, state: CellState.Gem } : cell
          )
        );

        // 检查是否翻完所有宝石
        const totalSafe = safeCount(minesCount);
        if (currentFields.length >= totalSafe) {
          const win = betAmount * odds;
          setBalance((prev) => prev + win);
          setResultMsg({ type: "win", amount: win });
          revealAllCells(mines, currentFields);
          setPlayState(PlayState.End);
          return;
        }

        // 继续翻下一格（每格延迟 500ms）
        if (idx + 1 < queue.length) {
          setTimeout(() => flipNext(idx + 1, remainingQueue), 500);
        } else {
          // 预选格子全部翻完且未踩雷 → 自动 Cashout
          const win = betAmount * odds;
          setBalance((prev) => prev + win);
          setResultMsg({ type: "win", amount: win });
          revealAllCells(mines, currentFields);
          setPlayState(PlayState.End);
        }
      };

      flipNext(0, queue);
    },
    [minesCount, betAmount, revealAllCells]
  );

  // ── 手动翻格 ──────────────────────────────────────────────────────
  const handleReveal = useCallback(
    (index: number) => {
      if (playState !== PlayState.Playing) return;
      if (revealedFields.includes(index)) return;
      // 自动模式下，点棋盘是在预选/取消预选格子
      if (gameMode === GameMode.Auto && playState === PlayState.Playing) {
        // 游戏进行中不应该走这里（自动模式 playing 时由 startAutoPlay 控制）
        return;
      }

      setPlayState(PlayState.Guessing);

      const isMine = minePositions.includes(index);
      const newFields = [...revealedFields, index];

      // 模拟网络延迟（50ms）
      setTimeout(() => {
        if (isMine) {
          // ── 踩雷：游戏结束 ──
          revealAllCells(minePositions, newFields, index);
          setRevealedFields(newFields);
          setResultMsg({ type: "lose", amount: 0 });
          setPlayState(PlayState.End);
        } else {
          // ── 宝石：更新赔率 ──
          const newOdds = calcOdds(newFields.length, minesCount);
          setCurrentOdds(newOdds);
          setRevealedFields(newFields);
          setGrids((prev) =>
            prev.map((cell) =>
              cell.index === index ? { ...cell, state: CellState.Gem } : cell
            )
          );

          // 检查是否翻完所有安全格子（自动赢得游戏）
          const totalSafe = safeCount(minesCount);
          if (newFields.length >= totalSafe) {
            const win = betAmount * newOdds;
            setBalance((prev) => prev + win);
            setResultMsg({ type: "win", amount: win });
            revealAllCells(minePositions, newFields);
            setPlayState(PlayState.End);
          } else {
            setPlayState(PlayState.Playing);
          }
        }
      }, 50);
    },
    [
      playState,
      gameMode,
      revealedFields,
      minePositions,
      minesCount,
      betAmount,
      revealAllCells,
    ]
  );

  // ── 自动模式：棋盘点击 = 预选/取消预选 ───────────────────────────
  const handleAutoSelect = useCallback(
    (index: number) => {
      if (playState !== PlayState.Pending) return;
      setAutoSelectedCells((prev) => {
        if (prev.includes(index)) return prev.filter((i) => i !== index);
        return [...prev, index];
      });
      setGrids((prev) =>
        prev.map((cell) => {
          if (cell.index !== index) return cell;
          return {
            ...cell,
            state:
              cell.state === CellState.Selected
                ? CellState.Initial
                : CellState.Selected,
          };
        })
      );
    },
    [playState]
  );

  // ── Cashout（手动） ────────────────────────────────────────────────
  const handleCashout = useCallback(() => {
    if (playState !== PlayState.Playing || revealedFields.length === 0) return;
    setPlayState(PlayState.Cashouting);

    const win = betAmount * currentOdds;
    setTimeout(() => {
      setBalance((prev) => prev + win);
      setResultMsg({ type: "win", amount: win });
      revealAllCells(minePositions, revealedFields);
      setPlayState(PlayState.End);
    }, 100);
  }, [
    playState,
    revealedFields,
    betAmount,
    currentOdds,
    minePositions,
    revealAllCells,
  ]);

  // ── Pick a Tile Randomly ──────────────────────────────────────────
  const handlePickRandom = useCallback(() => {
    if (playState !== PlayState.Playing) return;
    const idx = pickRandomTile(revealedFields);
    if (idx > 0) handleReveal(idx);
  }, [playState, revealedFields, handleReveal]);

  // ── 新一局 ────────────────────────────────────────────────────────
  const handleNewGame = useCallback(() => {
    resetBoard();
    setMinePositions([]);
    setCurrentOdds(1.0);
    setAutoSelectedCells([]);
    setPlayState(PlayState.Pending);
  }, [resetBoard]);

  // ── 切换游戏模式时清空预选 ─────────────────────────────────────────
  useEffect(() => {
    setAutoSelectedCells([]);
    resetBoard();
  }, [gameMode, resetBoard]);

  // ── 棋盘点击路由（根据模式分发） ──────────────────────────────────
  const handleCellClick = useCallback(
    (index: number) => {
      if (gameMode === GameMode.Auto && playState === PlayState.Pending) {
        handleAutoSelect(index);
      } else {
        handleReveal(index);
      }
    },
    [gameMode, playState, handleAutoSelect, handleReveal]
  );

  // ── 键盘快捷键：W=Cashout, P=PickRandom ────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "w" || e.key === "W") handleCashout();
      if (e.key === "p" || e.key === "P") handlePickRandom();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleCashout, handlePickRandom]);

  return (
    <div className="min-h-screen bg-[#0f1923] text-white flex flex-col">
      {/* ── 顶栏 ── */}
      <header className="h-12 border-b border-[#1a2c38] flex items-center px-6 gap-3">
        <a href="/" className="text-[#5a7a8a] hover:text-white text-sm transition-colors">
          ← 返回
        </a>
        <span className="text-[#2d4f63]">|</span>
        <span className="text-white font-bold tracking-wide">💣 Mines</span>
        <span className="ml-auto text-xs text-[#3d5f70]">RTP 98% · 5×5 棋盘</span>
      </header>

      {/* ── 主体 ── */}
      <main className="flex-1 flex items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-4xl flex flex-col lg:flex-row gap-6 lg:gap-8 items-start justify-center">

          {/* 左侧：控制面板 */}
          <div className="w-full lg:w-64 shrink-0">
            <BetPanel
              playState={playState}
              gameMode={gameMode}
              betAmount={betAmount}
              balance={balance}
              minesCount={minesCount}
              currentOdds={currentOdds}
              revealedCount={revealedFields.length}
              onBetAmountChange={setBetAmount}
              onMinesCountChange={setMinesCount}
              onGameModeChange={setGameMode}
              onBet={handleBet}
              onCashout={handleCashout}
              onPickRandom={handlePickRandom}
              onNewGame={handleNewGame}
              autoSelectedCount={autoSelectedCells.length}
            />
          </div>

          {/* 右侧：棋盘区域 */}
          <div className="flex-1 flex flex-col items-center gap-4 w-full max-w-[460px]">

            {/* 结果提示横幅 */}
            {resultMsg.type && (
              <div
                className={`w-full rounded-xl px-4 py-3 text-center font-bold text-lg animate-fade-in ${
                  resultMsg.type === "win"
                    ? "bg-[#0d2f1a] border border-[#00e701] text-[#00e701] shadow-[0_0_20px_rgba(0,231,1,0.2)]"
                    : "bg-[#2e0d0d] border border-[#ff4e4e] text-[#ff4e4e] shadow-[0_0_20px_rgba(255,78,78,0.2)]"
                }`}
              >
                {resultMsg.type === "win" ? (
                  <>🏆 恭喜获胜！+${resultMsg.amount.toFixed(2)}</>
                ) : (
                  <>💥 踩雷了！本金已扣除</>
                )}
              </div>
            )}

            {/* 游戏棋盘 */}
            <div className="w-full rounded-2xl bg-[#0d1f2b] border border-[#1a3044] p-4 shadow-2xl">
              <GameBoard
                grids={grids}
                playState={playState}
                onReveal={handleCellClick}
                autoSelectedCells={autoSelectedCells}
              />
            </div>

            {/* 快捷键提示 */}
            {playState === PlayState.Playing && gameMode === GameMode.Manual && (
              <div className="flex gap-4 text-xs text-[#3d5f70]">
                <span>
                  <kbd className="bg-[#1a2c38] border border-[#2d4f63] rounded px-1 py-0.5 text-[#5a7a8a]">W</kbd>{" "}
                  Cashout
                </span>
                <span>
                  <kbd className="bg-[#1a2c38] border border-[#2d4f63] rounded px-1 py-0.5 text-[#5a7a8a]">P</kbd>{" "}
                  随机翻格
                </span>
              </div>
            )}

            {/* 统计信息 */}
            <div className="w-full grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#0d1f2b] rounded-lg border border-[#1a3044] p-2">
                <div className="text-xs text-[#3d5f70]">地雷</div>
                <div className="text-white font-bold">{minesCount}</div>
              </div>
              <div className="bg-[#0d1f2b] rounded-lg border border-[#1a3044] p-2">
                <div className="text-xs text-[#3d5f70]">已翻</div>
                <div className="text-white font-bold">{revealedFields.length}</div>
              </div>
              <div className="bg-[#0d1f2b] rounded-lg border border-[#1a3044] p-2">
                <div className="text-xs text-[#3d5f70]">赔率</div>
                <div className="text-[#00e701] font-bold">{currentOdds.toFixed(2)}×</div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
