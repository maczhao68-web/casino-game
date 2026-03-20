"use client"

import { useState } from 'react';
import { RiskLevel, ROWS_CONFIG } from '../lib/constants';

interface GameControlsProps {
  rows: number;
  riskLevel: RiskLevel;
  onRowsChange: (rows: number) => void;
  onRiskLevelChange: (risk: RiskLevel) => void;
  onDropBall: () => void;
}

export default function GameControls({
  rows,
  riskLevel,
  onRowsChange,
  onRiskLevelChange,
  onDropBall
}: GameControlsProps) {
  const [autoDrop, setAutoDrop] = useState(false);

  const riskLevels = [
    { label: '低风险', value: RiskLevel.Low, color: 'bg-green-500' },
    { label: '中风险', value: RiskLevel.Medium, color: 'bg-yellow-500' },
    { label: '高风险', value: RiskLevel.High, color: 'bg-red-500' }
  ];

  return (
    <div className="bg-[#1e2329] p-6 rounded-lg space-y-6">
      <div className="space-y-3">
        <label className="text-white text-sm font-medium">行数: {rows}</label>
        <input
          type="range"
          min={ROWS_CONFIG.min}
          max={ROWS_CONFIG.max}
          step={ROWS_CONFIG.step}
          value={rows}
          onChange={(e) => onRowsChange(parseInt(e.target.value))}
          className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
        />
        <div className="flex justify-between text-xs text-gray-400">
          <span>{ROWS_CONFIG.min}</span>
          <span>{ROWS_CONFIG.max}</span>
        </div>
      </div>

      <div className="space-y-3">
        <label className="text-white text-sm font-medium">风险等级</label>
        <div className="grid grid-cols-3 gap-2">
          {riskLevels.map((risk) => (
            <button
              key={risk.value}
              onClick={() => onRiskLevelChange(risk.value)}
              className={`
                px-4 py-2 rounded-lg font-medium text-sm transition-all
                ${riskLevel === risk.value
                  ? `${risk.color} text-white shadow-lg`
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }
              `}
            >
              {risk.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <button
          onClick={onDropBall}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
        >
          投放球体 (空格键)
        </button>
        
        <div className="flex items-center justify-between text-sm text-gray-400">
          <span>自动投放</span>
          <button
            onClick={() => setAutoDrop(!autoDrop)}
            className={`
              relative inline-flex h-6 w-11 items-center rounded-full transition-colors
              ${autoDrop ? 'bg-blue-600' : 'bg-gray-700'}
            `}
          >
            <span
              className={`
                inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                ${autoDrop ? 'translate-x-6' : 'translate-x-1'}
              `}
            />
          </button>
        </div>
      </div>

      <div className="space-y-2 pt-4 border-t border-gray-700">
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">游戏模式</span>
          <span className="text-white font-medium">标准模式</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">目标槽位</span>
          <span className="text-white font-medium">{rows + 1}</span>
        </div>
      </div>

      <div className="bg-gray-800 p-4 rounded-lg space-y-2">
        <h3 className="text-white text-sm font-medium mb-2">游戏说明</h3>
        <p className="text-gray-400 text-xs leading-relaxed">
          • 点击"投放球体"或按空格键投放球<br/>
          • 球体会随机弹跳并落入底部槽位<br/>
          • 不同槽位有不同的赔付倍数<br/>
          • 调整行数和风险等级改变赔付表
        </p>
      </div>
    </div>
  );
}
