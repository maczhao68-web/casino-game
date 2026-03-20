"use client";

import Image from "next/image";
import { useState } from "react";

interface AmountControlProps {
  amount: number;
  onChange: (amount: number) => void;
}

export default function AmountControl({
  amount,
  onChange,
}: AmountControlProps) {
  const [inputValue, setInputValue] = useState("0.00");
  const handleClear = () => {
    setInputValue("0.00");
    onChange(0);
  };
  const handleHalf = () => {
    setInputValue((amount / 2).toString());
    onChange(amount / 2);
  };
  const handleDouble = () => {
    setInputValue((amount * 2).toString());
    onChange(amount * 2);
  };
  const handleMin = () => {
    setInputValue("0.001");
    onChange(0.001);
  };
  const handleMax = () => {
    setInputValue("1000");
    onChange(1000);
  };

  const handleBetAmountChange = (value: string) => {
    if (isNaN(Number(value))) return;
    setInputValue(value);
    onChange(Number(value));
  };

  return (
    <div className="bg-[#1C1E21] min-h-25 flex items-center justify-center gap-2.5">
      <span className="text-base text-white/50">Amount</span>
      <div
        className={(
          "w-full max-w-[750px] overflow-hidden bg-black/25 rounded-[6px] h-11 pl-2.5 pr-1 py-1 gap-3 flex items-center justify-between transition-opacity"
        )}
      >
        <div className="flex items-center gap-2.5 flex-auto overflow-hidden">
          <div className="relative w-4 h-4 shrink-0">

          </div>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              handleBetAmountChange(e.target.value);
            }}
            className="flex-auto min-w-0 bg-transparent text-base font-averta-semibold border-none outline-none disabled:cursor-not-allowed"
            placeholder="0.00"
          />
        </div>
        <button
          onClick={() => handleClear()}
          className="cursor-pointer bg-white/5 rounded p-2.5 text-white text-xs font-averta-semibold hover:bg-white/3 transition-colors h-[36px] flex items-center justify-center disabled:cursor-not-allowed disabled:hover:bg-white/5"
        >
          Clear
        </button>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => handleHalf()}
          className="cursor-pointer bg-white/5 rounded p-2.5 text-white text-xs font-averta-semibold hover:bg-white/3 transition-colors h-[36px] flex items-center justify-center disabled:cursor-not-allowed disabled:hover:bg-white/5"
        >
          1/2
        </button>
        <button
          onClick={() => handleDouble()}
          className="cursor-pointer bg-white/5 rounded p-2.5 text-white text-xs font-averta-semibold hover:bg-white/3 transition-colors h-[36px] flex items-center justify-center disabled:cursor-not-allowed disabled:hover:bg-white/5"
        >
          x2
        </button>
        <button
          onClick={() => handleMin()}
          className="cursor-pointer bg-white/5 rounded p-2.5 text-white text-xs font-averta-semibold hover:bg-white/3 transition-colors h-[36px] flex items-center justify-center disabled:cursor-not-allowed disabled:hover:bg-white/5"
        >
          Min
        </button>
        <button
          onClick={() => handleMax()}
          className="cursor-pointer bg-white/5 rounded p-2.5 text-white text-xs font-averta-semibold hover:bg-white/3 transition-colors h-[36px] flex items-center justify-center disabled:cursor-not-allowed disabled:hover:bg-white/5"
        >
          Max
        </button>
      </div>
    </div>
  );
}
