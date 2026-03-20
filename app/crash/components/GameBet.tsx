"use client";

import React, { useState } from "react";

interface GameBetProps {
  gameState: "WAITING" | "IN_PROGRESS" | "CRASHED";
  isConnected: boolean;
  currentBet: number | null;
  hasCashedOut: boolean;
  onPlaceBet: (amount: number) => void;
  onCashOut: () => void;
}

export default function GameBet({
  gameState,
  isConnected,
  currentBet,
  hasCashedOut,
  onPlaceBet,
  onCashOut,
}: GameBetProps) {
  const [betAmount, setBetAmount] = useState<number>(0.0);
  const [autoCashout, setAutoCashout] = useState<number>(0.0);

  // 处理下注金额变化
  const handleBetAmountChange = (value: string) => {
    const numValue = parseFloat(value) || 0;
    setBetAmount(Math.max(0, numValue));
  };

  // 处理自动兑现变化
  const handleAutoCashoutChange = (value: string) => {
    const numValue = parseFloat(value) || 0;
    setAutoCashout(Math.max(0, numValue));
  };

  // 快捷金额调整
  const adjustBetAmount = (
    type: "clear" | "half" | "double" | "min" | "max"
  ) => {
    switch (type) {
      case "clear":
        setBetAmount(0);
        break;
      case "half":
        setBetAmount((prev) => prev / 2);
        break;
      case "double":
        setBetAmount((prev) => prev * 2);
        break;
      case "min":
        setBetAmount(0.01);
        break;
      case "max":
        setBetAmount(100);
        break;
    }
  };

  // 处理下注
  const handlePlaceBet = () => {
    if (betAmount > 0 && gameState === "WAITING") {
      onPlaceBet(betAmount);
    }
  };

  // 处理兑现
  const handleCashOut = () => {
    if (gameState === "IN_PROGRESS" && !hasCashedOut) {
      onCashOut();
    }
    onCashOut();
  };

  // 判断是否可以下注
  const canPlaceBet =
    isConnected && gameState === "WAITING" && betAmount > 0 && !currentBet;

  // 判断是否可以兑现
  const canCashOut = gameState === "IN_PROGRESS" && !hasCashedOut;

  return (
    <div className="w-full bg-[#1A1D20] rounded-lg p-6 space-y-4">
      {/* 下注金额输入 */}
      <div className="space-y-2">
        <label className="text-white/50 text-sm">Bet Amount</label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50">
            💎
          </span>
          <input
            type="number"
            value={betAmount}
            onChange={(e) => handleBetAmountChange(e.target.value)}
            disabled={gameState === "IN_PROGRESS" || currentBet !== null}
            className="w-full bg-[#0F1215] text-white rounded-lg pl-12 pr-4 py-3 outline-none focus:ring-2 focus:ring-[#ABFD2B] disabled:opacity-50"
            placeholder="0.00"
            step="0.01"
            min="0"
          />
        </div>
      </div>

      {/* 快捷按钮 */}
      <div className="flex gap-2">
        <button
          onClick={() => adjustBetAmount("clear")}
          disabled={gameState === "IN_PROGRESS" || currentBet !== null}
          className="flex-1 bg-[#0F1215] hover:bg-[#1A1D20] text-white rounded-lg py-2 text-sm transition-colors disabled:opacity-50"
        >
          Clear
        </button>
        <button
          onClick={() => adjustBetAmount("half")}
          disabled={gameState === "IN_PROGRESS" || currentBet !== null}
          className="flex-1 bg-[#0F1215] hover:bg-[#1A1D20] text-white rounded-lg py-2 text-sm transition-colors disabled:opacity-50"
        >
          1/2
        </button>
        <button
          onClick={() => adjustBetAmount("double")}
          disabled={gameState === "IN_PROGRESS" || currentBet !== null}
          className="flex-1 bg-[#0F1215] hover:bg-[#1A1D20] text-white rounded-lg py-2 text-sm transition-colors disabled:opacity-50"
        >
          x2
        </button>
        <button
          onClick={() => adjustBetAmount("min")}
          disabled={gameState === "IN_PROGRESS" || currentBet !== null}
          className="flex-1 bg-[#0F1215] hover:bg-[#1A1D20] text-white rounded-lg py-2 text-sm transition-colors disabled:opacity-50"
        >
          Min
        </button>
        <button
          onClick={() => adjustBetAmount("max")}
          disabled={gameState === "IN_PROGRESS" || currentBet !== null}
          className="flex-1 bg-[#0F1215] hover:bg-[#1A1D20] text-white rounded-lg py-2 text-sm transition-colors disabled:opacity-50"
        >
          Max
        </button>
      </div>

      {/* 自动兑现 */}
      <div className="space-y-2">
        <label className="text-white/50 text-sm">Auto Cashout</label>
        <div className="relative">
          <input
            type="number"
            value={autoCashout}
            onChange={(e) => handleAutoCashoutChange(e.target.value)}
            disabled={gameState !== "IN_PROGRESS"}
            className="w-full bg-[#0F1215] text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-[#ABFD2B] disabled:opacity-50"
            placeholder="0.00"
            step="0.01"
            min="0"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50">
            x
          </span>
        </div>
      </div>
      {/* 下注/兑现按钮 */}
      {canCashOut ? (
        <button
          onClick={handleCashOut}
          className="w-full bg-gradient-to-r from-[#ABFD2B] to-[#8FE600] hover:from-[#9DE600] hover:to-[#7FD000] text-black font-bold rounded-lg py-4 text-lg transition-all transform hover:scale-[1.02] active:scale-[0.98]"
        >
          Cash Out
        </button>
      ) : (
        <button
          onClick={handlePlaceBet}
          disabled={!canPlaceBet}
          className="w-full bg-gradient-to-r from-[#ABFD2B] to-[#8FE600] hover:from-[#9DE600] hover:to-[#7FD000] text-black font-bold rounded-lg py-4 text-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
        >
          {gameState === "WAITING" ? "Play (Next Round)" : "Waiting..."}
        </button>
      )}

      {/* 连接状态提示 */}
      {!isConnected && (
        <div className="text-center text-red-500 text-sm">
          未连接到服务器...
        </div>
      )}

      {/* 当前下注信息 */}
      {currentBet && (
        <div className="bg-[#0F1215] rounded-lg p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-white/50">当前下注</span>
            <span className="text-white font-bold">💎 {currentBet}</span>
          </div>
          {hasCashedOut && (
            <div className="text-[#ABFD2B] text-sm text-center">✓ 已兑现</div>
          )}
        </div>
      )}
    </div>
  );
}
