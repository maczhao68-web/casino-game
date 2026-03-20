"use client";

/**
 * Double 游戏主页面
 */
import { useState } from "react";
import AmountControl from "./components/AmountControl";
import RollingArea from "./components/RollingArea";
import BetArea from "./components/BetArea";
import { ColorType, GameStatus } from "./lib/double/constants";
import { useCountdown } from "./hooks/useCountdown";

// 模拟投注数据类型
interface Bet {
  userId: number;
  userName: string;
  betAmount: string;
  currencyName: string;
  usd: number;
}

export default function DoublePage() {
  const [gameStatus, setGameStatus] = useState<GameStatus>(GameStatus.START);
  const [resultValue, setResultValue] = useState<number | undefined>();

  // 投注倒计时（10秒）
  const bettingCountdown = useCountdown({
    seconds: 10,
    enableMilliseconds: true,
    autoStart: true,
    onComplete: () => {
      setGameStatus(GameStatus.PROGRESS);
      const randomResult = Math.floor(Math.random() * 15);
      setResultValue(randomResult);
      rollingCountdown.restart();
    },
  });

  // 滚动倒计时（3秒）
  const rollingCountdown = useCountdown({
    seconds: 7,
    autoStart: false,
    onComplete: () => {
      setGameStatus(GameStatus.ENDED);
      resultCountdown.restart();
    },
  });

  // 结果显示倒计时（2秒）
  const resultCountdown = useCountdown({
    seconds: 2,
    autoStart: false,
    onComplete: () => {
      setGameStatus(GameStatus.START);
      setResultValue(undefined);
      setRedBets([]);
      setBlackBets([]);
      setWhiteBets([]);
      setUserBets({ red: 0, black: 0, white: 0 });
      bettingCountdown.restart();
    },
  });

  // 用户余额
  const [balance, setBalance] = useState(852.39);

  // 当前投注金额
  const [betAmount, setBetAmount] = useState(3.0);

  // 投注数据
  const [redBets, setRedBets] = useState<Bet[]>([
    {
      userId: 2,
      userName: "code-search",
      betAmount: "3.00",
      currencyName: "USD",
      usd: 3.0,
    },
    {
      userId: 3,
      userName: "witney",
      betAmount: "1.00",
      currencyName: "USD",
      usd: 1.0,
    },
    {
      userId: 4,
      userName: "zoom",
      betAmount: "1.00",
      currencyName: "USD",
      usd: 1.0,
    },
  ]);
  const [blackBets, setBlackBets] = useState<Bet[]>([
    {
      userId: 5,
      userName: "adore wolverine",
      betAmount: "3.00",
      currencyName: "USD",
      usd: 3.0,
    },
    {
      userId: 6,
      userName: "a-train",
      betAmount: "3.00",
      currencyName: "USD",
      usd: 3.0,
    },
    {
      userId: 7,
      userName: "a-train",
      betAmount: "3.00",
      currencyName: "USD",
      usd: 3.0,
    },
  ]);
  const [whiteBets, setWhiteBets] = useState<Bet[]>([
    {
      userId: 8,
      userName: "a-train",
      betAmount: "3.00",
      currencyName: "USD",
      usd: 3.0,
    },
    {
      userId: 9,
      userName: "s-train",
      betAmount: "3.00",
      currencyName: "USD",
      usd: 3.0,
    },
    {
      userId: 10,
      userName: "the_hoard",
      betAmount: "3.00",
      currencyName: "USD",
      usd: 3.0,
    },
    {
      userId: 11,
      userName: "luvvit1",
      betAmount: "3.00",
      currencyName: "USD",
      usd: 3.0,
    },
  ]);
  const [userBets, setUserBets] = useState({
    red: 0,
    black: 0,
    white: 0,
  });

  // 处理下注
  const handleBet = (color: ColorType) => {
    if (gameStatus !== GameStatus.START || betAmount <= 0) {
      return;
    }

    // 创建投注数据
    const bet: Bet = {
      userId: 1,
      userName: "You",
      betAmount: betAmount.toString(),
      currencyName: "USD",
      usd: betAmount,
    };

    // 根据颜色添加到对应列表
    switch (color) {
      case ColorType.RED:
        setRedBets((prev) => [bet, ...prev]);
        setUserBets((prev) => ({ ...prev, red: prev.red + betAmount }));
        break;
      case ColorType.BLACK:
        setBlackBets((prev) => [bet, ...prev]);
        setUserBets((prev) => ({ ...prev, black: prev.black + betAmount }));
        break;
      case ColorType.WHITE:
        setWhiteBets((prev) => [bet, ...prev]);
        setUserBets((prev) => ({ ...prev, white: prev.white + betAmount }));
        break;
    }
    setBalance((prev) => prev - betAmount);
  };

  return (
    <div className="relative min-h-screen bg-[#141518]">
      <div className="bg-linear-180 from-[#1C1E21] to-[#222427]">
        <RollingArea
          status={gameStatus}
          resultValue={resultValue}
          countdown={bettingCountdown.timeLeft}
        />
      </div>
      <AmountControl amount={betAmount} onChange={setBetAmount} />
      <div className="grid grid-cols-3 gap-1 p-10">
        <BetArea
          type={ColorType.RED}
          bets={redBets}
          onClick={() => handleBet(ColorType.RED)}
        />
        <BetArea
          type={ColorType.WHITE}
          bets={whiteBets}
          onClick={() => handleBet(ColorType.WHITE)}
        />
        <BetArea
          type={ColorType.BLACK}
          bets={blackBets}
          onClick={() => handleBet(ColorType.BLACK)}
        />
      </div>
    </div>
  );
}
