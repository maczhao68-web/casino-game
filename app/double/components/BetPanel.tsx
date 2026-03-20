"use client";

/**
 * 投注控制面板组件
 */
import { useState } from "react";
import { ColorType } from "../lib/double/constants";

interface BetPanelProps {
  onBet: (amount: number, color: ColorType) => void;
  disabled?: boolean;
}

// 快捷金额选项
const QUICK_AMOUNTS = [0.001, 0.01, 0.1, 1, 10, 100, 1000, 10000];

// 倍数选项
const MULTIPLIERS = [0.5, 2, 3];

export default function BetPanel({ onBet, disabled = false }: BetPanelProps) {
  const [amount, setAmount] = useState(0.001);
  const [selectedColor, setSelectedColor] = useState<ColorType>(ColorType.RED);

  // 处理快捷金额选择
  const handleQuickAmount = (value: number) => {
    setAmount(value);
  };

  // 处理倍数调整
  const handleMultiplier = (multiplier: number) => {
    setAmount((prev) => Math.max(0.001, prev * multiplier));
  };

  // 处理下注
  const handleBet = () => {
    if (!disabled && amount > 0) {
      onBet(amount, selectedColor);
    }
  };

  return (
    <div className="w-full max-w-xs bg-gray-800/50 rounded-lg p-4 space-y-4">
      {/* 金额显示 */}
      <div>
        <label className="text-gray-400 text-sm mb-2 block">Amount Ⓢ</label>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(Math.max(0, parseFloat(e.target.value) || 0))}
          className="w-full bg-gray-900/50 text-white px-4 py-3 rounded-lg border border-gray-700 focus:border-green-500 focus:outline-none"
          step="0.001"
          min="0.001"
        />
      </div>

      {/* 倍数按钮 */}
      <div className="flex gap-2">
        {MULTIPLIERS.map((multiplier) => (
          <button
            key={multiplier}
            onClick={() => handleMultiplier(multiplier)}
            className="flex-1 bg-gray-700/50 hover:bg-gray-600/50 text-white py-2 rounded-lg transition-colors text-sm"
          >
            {multiplier}x
          </button>
        ))}
      </div>

      {/* 快捷金额按钮 */}
      <div className="grid grid-cols-4 gap-2">
        {QUICK_AMOUNTS.map((value) => (
          <button
            key={value}
            onClick={() => handleQuickAmount(value)}
            className={`
              py-2 rounded-lg text-sm font-medium transition-colors
              ${
                amount === value
                  ? "bg-green-500 text-black"
                  : "bg-gray-700/50 hover:bg-gray-600/50 text-white"
              }
            `}
          >
            {value >= 1000 ? `${value / 1000}k` : value}
          </button>
        ))}
      </div>

      {/* 颜色选择 */}
      <div>
        <label className="text-gray-400 text-sm mb-2 block">Select Color</label>
        <div className="flex gap-3">
          <button
            onClick={() => setSelectedColor(ColorType.RED)}
            className={`
              w-10 h-10 rounded-full border-2 transition-all
              ${
                selectedColor === ColorType.RED
                  ? "border-white ring-2 ring-green-500"
                  : "border-transparent"
              }
            `}
          >
            <div className="w-full h-full bg-red-500 rounded-full" />
          </button>
          <button
            onClick={() => setSelectedColor(ColorType.WHITE)}
            className={`
              w-10 h-10 rounded-full border-2 transition-all
              ${
                selectedColor === ColorType.WHITE
                  ? "border-white ring-2 ring-green-500"
                  : "border-transparent"
              }
            `}
          >
            <div className="w-full h-full bg-green-500 rounded-full flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M11 3L6 13h5l-1 7 9-12h-5l2-5z" />
              </svg>
            </div>
          </button>
          <button
            onClick={() => setSelectedColor(ColorType.BLACK)}
            className={`
              w-10 h-10 rounded-full border-2 transition-all
              ${
                selectedColor === ColorType.BLACK
                  ? "border-white ring-2 ring-green-500"
                  : "border-transparent"
              }
            `}
          >
            <div className="w-full h-full bg-gray-700 rounded-full" />
          </button>
        </div>
      </div>

      {/* 下注按钮 */}
      <button
        onClick={handleBet}
        disabled={disabled || amount <= 0}
        className={`
          w-full py-4 rounded-lg font-bold text-lg transition-all
          ${
            disabled || amount <= 0
              ? "bg-gray-600 text-gray-400 cursor-not-allowed"
              : "bg-green-500 hover:bg-green-600 text-black"
          }
        `}
      >
        Bet
      </button>
    </div>
  );
}
