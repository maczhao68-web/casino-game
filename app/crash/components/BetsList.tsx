"use client";

import React, { useState } from "react";
import Image from "next/image";

// 定义下注记录类型
export interface BetRecord {
  userId: string;
  username: string;
  avatar?: string;
  betAmount: number;
  cashoutMultiplier?: number;
  hasCashedOut: boolean;
  winAmount?: number;
}

interface BetsListProps {
  bets: BetRecord[];
  totalPool: number;
}

export default function BetsList({ bets, totalPool }: BetsListProps) {
  const [showAll, setShowAll] = useState(false);

  // 显示的下注记录数量
  const displayBets = showAll ? bets : bets.slice(0, 7);
  const hasMore = bets.length > 7;

  // 获取头像 URL
  const getAvatarUrl = (avatar?: string) => {
    if (avatar) return avatar;
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}`;
  };

  return (
    <div className="w-full bg-[#1A1D20] rounded-lg overflow-hidden">
      {/* 头部信息 */}
      <div className="bg-[#0F1215] px-6 py-4 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-2">
          <span className="text-white font-bold text-lg">{bets.length}</span>
          <span className="text-white/50 text-sm">/ 2,810 Players</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-white/50 text-sm">💎</span>
          <span className="text-[#ABFD2B] font-bold text-lg">{totalPool.toFixed(2)}</span>
        </div>
      </div>

      {/* 表头 */}
      <div className="px-6 py-3 bg-[#0F1215]/50 grid grid-cols-[2fr,1fr,1fr] gap-4 text-white/50 text-xs font-medium border-b border-white/5">
        <div>User</div>
        <div className="text-right">Cashout</div>
        <div className="text-right">Amount</div>
      </div>

      {/* 下注列表 */}
      <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
        {displayBets.length > 0 ? (
          displayBets.map((bet, index) => (
            <div
              key={`${bet.userId}-${index}`}
              className="px-6 py-4 grid grid-cols-[2fr,1fr,1fr] gap-4 items-center border-b border-white/5 hover:bg-white/5 transition-colors"
            >
              {/* 用户信息 */}
              <div className="flex items-center gap-3">
                <div className="relative w-10 h-10 rounded-full overflow-hidden flex-shrink-0">
                  <Image
                    src={getAvatarUrl(bet.avatar)}
                    alt={bet.username}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-white font-medium truncate">
                    {bet.username}
                  </span>
                  {/* VIP 徽章 */}
                  <span className="flex-shrink-0 bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-[10px] px-1.5 py-0.5 rounded font-bold">
                    VIP
                  </span>
                  {/* 皇冠图标 */}
                  <span className="flex-shrink-0 text-yellow-500 text-sm">👑</span>
                </div>
              </div>

              {/* 兑现倍数 */}
              <div className="text-right">
                {bet.hasCashedOut && bet.cashoutMultiplier ? (
                  <span className="text-[#ABFD2B] font-bold">
                    {bet.cashoutMultiplier.toFixed(2)}x
                  </span>
                ) : (
                  <span className="text-white/30">-</span>
                )}
              </div>

              {/* 下注金额 */}
              <div className="text-right">
                <div className="flex items-center justify-end gap-1">
                  <span className="text-white/50 text-sm">💎</span>
                  <span className="text-white font-medium">
                    {bet.betAmount.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="px-6 py-12 text-center text-white/30">
            暂无下注记录
          </div>
        )}
      </div>

      {/* Show More 按钮 */}
      {hasMore && (
        <div className="px-6 py-4 border-t border-white/5">
          <button
            onClick={() => setShowAll(!showAll)}
            className="w-full bg-[#0F1215] hover:bg-[#1A1D20] text-white rounded-lg py-3 text-sm transition-colors font-medium"
          >
            {showAll ? "Show Less" : "Show More"}
          </button>
        </div>
      )}

      {/* 自定义滚动条样式 */}
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
}
