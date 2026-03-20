"use client"

import { useState, useRef } from 'react';
import PlinkoCanvas from './components/PlinkoCanvas';
import GameControls from './components/GameControls';
import { RiskLevel, ROWS_CONFIG } from './lib/constants';

interface DropResult {
  path: string;
  position: number;
  payout: number;
}

export default function PlinkoPage() {
  const [rows, setRows] = useState(ROWS_CONFIG.default);
  const [riskLevel, setRiskLevel] = useState(RiskLevel.Low);
  const [lastResult, setLastResult] = useState<DropResult | null>(null);
  const [history, setHistory] = useState<DropResult[]>([]);
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleDropBall = () => {
    if (canvasRef.current) {
      const dropBallFn = (canvasRef.current as any).dropBall;
      if (dropBallFn) {
        dropBallFn();
      }
    }
  };

  const handleBallDropped = (result: DropResult) => {
    console.log('球体落入位置:', result);
    setLastResult(result);
    setHistory(prev => [result, ...prev].slice(0, 10)); // 保留最近10条记录
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8 text-center">
          🎮 Plinko 游戏
        </h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 游戏画布 */}
          <div className="lg:col-span-2 space-y-4">
            <div ref={canvasRef}>
              <PlinkoCanvas 
                rows={rows} 
                riskLevel={riskLevel}
                onDrop={handleBallDropped}
              />
            </div>

            {/* 最后落点结果显示 */}
            {lastResult && (
              <div className="bg-[#1e2329] p-6 rounded-lg">
                <h3 className="text-white text-lg font-bold mb-4">最后落点</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-gray-800 p-4 rounded-lg text-center">
                    <div className="text-gray-400 text-sm mb-1">槽位位置</div>
                    <div className="text-white text-2xl font-bold">{lastResult.position}</div>
                  </div>
                  <div className="bg-gray-800 p-4 rounded-lg text-center">
                    <div className="text-gray-400 text-sm mb-1">赔付倍数</div>
                    <div className="text-yellow-400 text-2xl font-bold">{lastResult.payout}x</div>
                  </div>
                  <div className="bg-gray-800 p-4 rounded-lg text-center">
                    <div className="text-gray-400 text-sm mb-1">路径长度</div>
                    <div className="text-white text-2xl font-bold">{lastResult.path.length}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 游戏控制面板 */}
          <div className="space-y-4">
            <GameControls
              rows={rows}
              riskLevel={riskLevel}
              onRowsChange={setRows}
              onRiskLevelChange={setRiskLevel}
              onDropBall={handleDropBall}
            />

            {/* 历史记录 */}
            {history.length > 0 && (
              <div className="bg-[#1e2329] p-6 rounded-lg">
                <h3 className="text-white text-lg font-bold mb-4">历史记录</h3>
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {history.map((item, index) => (
                    <div 
                      key={index}
                      className="bg-gray-800 p-3 rounded-lg flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-gray-400">#{history.length - index}</span>
                        <span className="text-white">位置 {item.position}</span>
                      </div>
                      <span className={`font-bold ${
                        item.payout >= 10 ? 'text-red-400' :
                        item.payout >= 5 ? 'text-yellow-400' :
                        item.payout >= 2 ? 'text-green-400' :
                        'text-gray-400'
                      }`}>
                        {item.payout}x
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 底部信息 */}
        <div className="mt-8 text-center text-gray-400 text-sm">
          <p>基于 PixiJS 7.x 构建的高性能 Plinko 游戏</p>
          <p className="mt-2">支持 8-16 行配置，三种风险等级</p>
        </div>
      </div>
    </div>
  );
}