"use client";

import { PlayState, GameMode, MIN_MINES, MAX_MINES } from "../lib/constants";
import { calcNextOdds, calcCashoutAmount } from "../lib/gameLogic";

interface BetPanelProps {
  playState: PlayState;
  gameMode: GameMode;
  betAmount: number;
  balance: number;
  minesCount: number;
  currentOdds: number;
  revealedCount: number;
  onBetAmountChange: (v: number) => void;
  onMinesCountChange: (v: number) => void;
  onGameModeChange: (v: GameMode) => void;
  onBet: () => void;
  onCashout: () => void;
  onPickRandom: () => void;
  onNewGame: () => void;
  // 自动模式
  autoSelectedCount?: number;
  onAutoSelectToggle?: () => void;
}

export default function BetPanel({
  playState,
  gameMode,
  betAmount,
  balance,
  minesCount,
  currentOdds,
  revealedCount,
  onBetAmountChange,
  onMinesCountChange,
  onGameModeChange,
  onBet,
  onCashout,
  onPickRandom,
  onNewGame,
  autoSelectedCount = 0,
}: BetPanelProps) {
  const isPending = playState === PlayState.Pending;
  const isPlaying = playState === PlayState.Playing;
  const isGuessing = playState === PlayState.Guessing;
  const isEnd = playState === PlayState.End;

  const cashoutAmount = calcCashoutAmount(betAmount, currentOdds);
  const nextOdds =
    revealedCount > 0
      ? calcNextOdds(currentOdds, revealedCount, minesCount)
      : calcNextOdds(1, 0, minesCount);

  // 投注金额调节
  const handleAmountInput = (v: string) => {
    const num = parseFloat(v);
    if (!isNaN(num) && num >= 0) onBetAmountChange(num);
  };

  return (
    <div className="w-64 flex flex-col gap-4">
      {/* ── 模式 Tab ── */}
      <div className="flex rounded-lg overflow-hidden border border-[#2d4f63] bg-[#0d1f2b]">
        {[GameMode.Manual, GameMode.Auto].map((mode) => (
          <button
            key={mode}
            disabled={isPlaying || isGuessing}
            onClick={() => onGameModeChange(mode)}
            className={`flex-1 py-2 text-sm font-semibold transition-colors ${
              gameMode === mode
                ? "bg-[#1a3a4a] text-white"
                : "text-[#5a7a8a] hover:text-white"
            } disabled:cursor-not-allowed`}
          >
            {mode === GameMode.Manual ? "手动" : "自动"}
          </button>
        ))}
      </div>

      {/* ── 投注金额 ── */}
      <div className="flex flex-col gap-1">
        <label className="text-xs text-[#5a7a8a] uppercase tracking-wider">
          投注金额
        </label>
        <div className="flex items-center bg-[#0d1f2b] border border-[#2d4f63] rounded-lg px-3 h-11 gap-2">
          <span className="text-[#5a7a8a] text-sm">$</span>
          <input
            type="number"
            min={0.01}
            step={0.01}
            value={betAmount}
            onChange={(e) => handleAmountInput(e.target.value)}
            disabled={isPlaying || isGuessing}
            className="flex-1 bg-transparent text-white text-sm outline-none disabled:opacity-50 [&::-webkit-inner-spin-button]:appearance-none"
          />
        </div>
        {/* 快捷按钮 */}
        <div className="grid grid-cols-4 gap-1 mt-1">
          {["½", "2×", "Min", "Max"].map((label) => (
            <button
              key={label}
              disabled={isPlaying || isGuessing}
              onClick={() => {
                if (label === "½") onBetAmountChange(Math.max(0.01, betAmount / 2));
                if (label === "2×") onBetAmountChange(betAmount * 2);
                if (label === "Min") onBetAmountChange(0.01);
                if (label === "Max") onBetAmountChange(Math.floor(balance));
              }}
              className="py-1 text-xs text-[#5a7a8a] bg-[#0d1f2b] border border-[#2d4f63] rounded hover:text-white hover:border-[#3d8fa0] transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── 地雷数量 ── */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <label className="text-xs text-[#5a7a8a] uppercase tracking-wider">
            地雷数量
          </label>
          <div className="flex items-center gap-2">
            <button
              disabled={isPlaying || isGuessing || minesCount <= MIN_MINES}
              onClick={() => onMinesCountChange(minesCount - 1)}
              className="w-6 h-6 rounded bg-[#1a2c38] border border-[#2d4f63] text-white text-sm flex items-center justify-center hover:bg-[#1e3444] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              −
            </button>
            <span className="text-white font-bold w-6 text-center">{minesCount}</span>
            <button
              disabled={isPlaying || isGuessing || minesCount >= MAX_MINES}
              onClick={() => onMinesCountChange(minesCount + 1)}
              className="w-6 h-6 rounded bg-[#1a2c38] border border-[#2d4f63] text-white text-sm flex items-center justify-center hover:bg-[#1e3444] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ＋
            </button>
          </div>
        </div>
        <input
          type="range"
          min={MIN_MINES}
          max={MAX_MINES}
          value={minesCount}
          disabled={isPlaying || isGuessing}
          onChange={(e) => onMinesCountChange(parseInt(e.target.value))}
          className="w-full accent-[#00e701] disabled:opacity-40 disabled:cursor-not-allowed"
        />
        <div className="flex justify-between text-[10px] text-[#3d5f70]">
          <span>1</span>
          <span>💎 安全格 {25 - minesCount}</span>
          <span>24</span>
        </div>
      </div>

      {/* ── 赔率信息卡 ── */}
      {(isPlaying || isEnd || isGuessing) && (
        <div className="rounded-lg bg-[#0d1f2b] border border-[#2d4f63] p-3 flex flex-col gap-2">
          <div className="flex justify-between text-xs text-[#5a7a8a]">
            <span>当前赔率</span>
            <span className="text-[#00e701] font-bold">
              {currentOdds.toFixed(4)}×
            </span>
          </div>
          {isPlaying && revealedCount > 0 && (
            <div className="flex justify-between text-xs text-[#5a7a8a]">
              <span>下一格赔率</span>
              <span className="text-yellow-400 font-bold">
                {nextOdds.toFixed(4)}×
              </span>
            </div>
          )}
          <div className="flex justify-between text-xs text-[#5a7a8a]">
            <span>已翻宝石</span>
            <span className="text-white">{revealedCount} / {25 - minesCount}</span>
          </div>
          {isPlaying && revealedCount > 0 && (
            <div className="h-px bg-[#2d4f63] my-1" />
          )}
          {isPlaying && revealedCount > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-[#5a7a8a]">收益</span>
              <span className="text-[#00e701] font-bold">
                ${cashoutAmount.toFixed(2)}
              </span>
            </div>
          )}
        </div>
      )}

      {/* ── 主按钮区 ── */}
      <div className="flex flex-col gap-2">
        {/* BET 按钮 */}
        {(isPending || isEnd) && (
          <button
            onClick={isEnd ? onNewGame : onBet}
            disabled={betAmount <= 0 || betAmount > balance}
            className="w-full h-12 rounded-xl font-bold text-base bg-[#00e701] text-black hover:bg-[#00cc01] active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(0,231,1,0.3)]"
          >
            {isEnd ? "🔄 新一局" : "🎰 开始游戏"}
          </button>
        )}

        {/* Cash Out 按钮（游戏进行中，且已翻至少1格） */}
        {isPlaying && revealedCount > 0 && (
          <button
            onClick={onCashout}
            className="w-full h-12 rounded-xl font-bold text-base bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-black hover:from-[#fbbf24] hover:to-[#f59e0b] active:scale-[0.98] transition-all shadow-[0_0_15px_rgba(245,158,11,0.3)]"
          >
            💰 Cash Out ${cashoutAmount.toFixed(2)}
          </button>
        )}

        {/* Pick a Tile 按钮（手动模式游戏进行中） */}
        {isPlaying && gameMode === GameMode.Manual && (
          <button
            onClick={onPickRandom}
            className="w-full h-10 rounded-xl text-sm font-semibold bg-[#1a2c38] border border-[#2d4f63] text-[#5a9aaa] hover:text-white hover:border-[#3d8fa0] hover:bg-[#1e3444] transition-all"
          >
            🎲 随机翻一格
          </button>
        )}

        {/* 加载中状态 */}
        {isGuessing && (
          <div className="w-full h-12 rounded-xl bg-[#1a2c38] border border-[#2d4f63] flex items-center justify-center gap-2 text-[#5a7a8a] text-sm">
            <span className="animate-spin">⟳</span>
            <span>翻格中...</span>
          </div>
        )}
      </div>

      {/* ── 余额 ── */}
      <div className="flex justify-between items-center px-1">
        <span className="text-xs text-[#3d5f70]">余额</span>
        <span className="text-sm font-bold text-white">${balance.toFixed(2)}</span>
      </div>

      {/* ── 自动模式说明 ── */}
      {gameMode === GameMode.Auto && isPending && (
        <div className="text-xs text-[#3d5f70] bg-[#0d1f2b] border border-[#2d4f63] rounded-lg p-2 leading-relaxed">
          💡 自动模式：先在棋盘上点选格子（黄色标记），然后点击开始，系统将自动顺序翻开全部预选格子。
        </div>
      )}

      {/* 自动模式：预选数量提示 */}
      {gameMode === GameMode.Auto && autoSelectedCount > 0 && isPending && (
        <div className="text-center text-sm text-yellow-400">
          已预选 {autoSelectedCount} 格
        </div>
      )}
    </div>
  );
}
