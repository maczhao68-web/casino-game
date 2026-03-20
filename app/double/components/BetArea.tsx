"use client";

import Image from "next/image";
import { ColorType, getColorIconByType } from "../lib/double/constants";

interface Bet {
  userId: number;
  userName: string;
  betAmount: string;
  currencyName: string;
  usd: number;
}

interface BetAreaProps {
  type: ColorType;
  bets: Bet[];
  onClick?: () => void;
}

export default function BetArea({ type, bets, onClick }: BetAreaProps) {
  const totalBets = bets.reduce((sum, bet) => sum + bet.usd, 0);
  const betCount = bets.length;

  const getColorConfig = () => {
    switch (type) {
      case ColorType.RED:
        return {
          bg: "bg-[#FF3E3E]/10",
          headerBg: "bg-[#E82525]",
          iconBg: "bg-[#FF3E3E]",
          label: "X2 Red",
          multiplier: "2",
        };
      case ColorType.WHITE:
        return {
          bg: "bg-[#ABFD2B]/10",
          headerBg: "bg-[#7ECF00]",
          iconBg: "bg-[#ABFD2B]",
          label: "X14 Green",
          multiplier: "14",
        };
      case ColorType.BLACK:
        return {
          bg: "bg-white/10",
          headerBg: "bg-white/20",
          iconBg: "bg-white/10",
          label: "X2 Gray",
          multiplier: "2",
        };
    }
  };

  const config = getColorConfig();

  return (
    <div className={`${config.bg} p-2.5 overflow-hidden`}>
      <div
        onClick={onClick}
        className={`${config.headerBg} px-5 py-4 flex items-center justify-between cursor-pointer rounded-[10px]`}
      >
        <div
          className={`${config.iconBg} size-12 rounded-lg flex items-center justify-center border-2 border-black/25`}
        >
          <div className="relative size-6">
            <Image
              src={getColorIconByType(type)}
              alt="color icon"
              fill
              objectFit="cover"
              quality={100}
            />
          </div>
        </div>
        <h3 className={`text-2xl`}>{config.label}</h3>
      </div>

      <div className="mt-5 mb-4 flex items-center gap-2">
        <div className="text-white/70 text-xl">
          <span className="text-white">{betCount}</span> Bets Total
        </div>
        <div className="ml-auto">{totalBets.toFixed(2)}</div>
      </div>
      <div className="pt-5 h-70 overflow-y-auto space-y-5 border-dashed border-t border-white/20">
        {bets.map((bet, index) => (
          <div key={index} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="w-10 aspect-square bg-white/10 rounded-full flex items-center justify-center shrink-0">
                {bet.userName.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0 max-w-50">
                <div className="text-white/70 text-base truncate">
                  {bet.userName}
                </div>
              </div>
            </div>
            <div className="shrink-0">
              <span className="text-base">{bet.usd.toFixed(2)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
