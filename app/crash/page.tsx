"use client";

import { useEffect, useState, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { GameState } from "./utils/canvasDrawUtils";
import GameCanvas from "./components/GameCanvas";
import GameBet from "./components/GameBet";
import BetsList, { BetRecord } from "./components/BetsList";

export default function CrashPage() {
  const SOCKET_URL = "http://localhost:3001";
  const userInfo = {
    user_id: 1,
    nick_name: "John Doe",
  };
  const [socket, setSocket] = useState<null | Socket>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [gameState, setGameState] = useState<GameState["gameState"]>("WAITING");
  const [gameId, setGameId] = useState(0);
  const [currentMultiplier, setCurrentMultiplier] = useState(1.0);
  const [crashPoint, setCrashPoint] = useState(null);
  const [currentBet, setCurrentBet] = useState<number | null>(null);
  const [hasCashedOut, setHasCashedOut] = useState(true);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [bets, setBets] = useState<BetRecord[]>([]);
  const [totalPool, setTotalPool] = useState(0);

  // 用于精确倒计时的 ref
  const countdownStartRef = useRef<{
    timestamp: number;
    initialTime: number;
  } | null>(null);

  useEffect(() => {
    const newSocket = io(SOCKET_URL, {
      transports: ["websocket"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    newSocket.on("connect", () => {
      console.log("✅ 已连接到服务器");
      setIsConnected(true);
      newSocket.emit("join", {
        userId: userInfo?.user_id,
        username: userInfo?.nick_name,
      });
    });

    newSocket.on("disconnect", () => {
      console.log("❌ 与服务器断开连接");
      setIsConnected(false);
    });

    newSocket.on("error", (data) => {
      console.error("错误:", data.message);
      alert(data.message);
    });

    // 游戏状态事件
    newSocket.on("gameState", (data) => {
      // console.log("游戏状态:", data);
      setGameState(data.state);
      setGameId(data.gameId);
      setTimeRemaining(data.timeRemaining || 0);

      if (data.state === "WAITING") {
        setCurrentMultiplier(1.0);
        setCrashPoint(null);
        setCurrentBet(null);
        setHasCashedOut(false);

        // 记录倒计时开始时间，用于精确计算
        if (data.timeRemaining > 0) {
          countdownStartRef.current = {
            timestamp: Date.now(),
            initialTime: data.timeRemaining,
          };
        }
      }
    });

    newSocket.on("gameStart", (data) => {
      // console.log("游戏开始:", data);
      setGameState("IN_PROGRESS");
      setCurrentMultiplier(1.0);
      setHasCashedOut(false);
    });

    newSocket.on("multiplierUpdate", (data) => {
      setCurrentMultiplier(data.multiplier);
    });

    newSocket.on("gameCrash", (data) => {
      // console.log("游戏崩溃:", data);
      setGameState("CRASHED");
      setCrashPoint(data.crashPoint);
    });

    newSocket.on("betPlaced", (data) => {
      console.log("下注成功:", data);
      setCurrentBet(data.amount);
    });

    newSocket.on("cashOutSuccess", (data) => {
      console.log("兑现成功:", data);
      setHasCashedOut(true);
    });

    newSocket.on("gameHistory", (data) => {});

    newSocket.on("betUpdate", (data) => {
      console.log("玩家下注:", data);
      // 更新下注列表
      if (data.bets) {
        const betRecords: BetRecord[] = data.bets.map(
          (bet: {
            userId: string;
            username: string;
            avatar: string;
            amount: number;
          }) => ({
            userId: bet.userId,
            username: bet.username,
            avatar: bet.avatar,
            betAmount: bet.amount,
            cashoutMultiplier: undefined,
            hasCashedOut: false,
          })
        );
        setBets(betRecords);

        // 计算总奖池
        const total = betRecords.reduce((sum, bet) => sum + bet.betAmount, 0);
        setTotalPool(total);
      }
    });

    newSocket.on("playerCashOut", (data) => {
      console.log("玩家兑现:", data);
      // 更新对应玩家的兑现状态
      setBets((prevBets) =>
        prevBets.map((bet) =>
          bet.userId === data.userId
            ? {
                ...bet,
                hasCashedOut: true,
                cashoutMultiplier: data.multiplier,
                winAmount: data.winAmount,
              }
            : bet
        )
      );
    });

    setTimeout(() => {
      setSocket(newSocket);
    }, 0);

    return () => {
      newSocket.close();
    };
  }, []);

  // 精确的倒计时 - 使用时间差值计算
  useEffect(() => {
    if (gameState !== "WAITING" || !countdownStartRef.current) return;

    const { timestamp: startTime, initialTime } = countdownStartRef.current;
    const targetEndTime = startTime + initialTime;

    const timer = setInterval(() => {
      const now = Date.now();
      const remaining = Math.max(0, targetEndTime - now);

      setTimeRemaining(remaining);

      // 当倒计时结束时清除定时器和 ref
      if (remaining <= 0) {
        clearInterval(timer);
        countdownStartRef.current = null;
      }
    }, 50); // 使用 50ms 更新频率，更流畅

    return () => {
      clearInterval(timer);
    };
  }, [gameState]); // 只依赖 gameState，当状态变化时重新执行

  // 处理下注
  const handlePlaceBet = (amount: number) => {
    if (!socket || !isConnected) return;

    socket.emit("placeBet", {
      gameId,
      betAmount: amount,
      userId: userInfo?.user_id,
      username: userInfo?.nick_name,
    });
  };

  // 处理兑现
  const handleCashOut = () => {
    if (!socket || !isConnected) return;

    socket.emit("cashOut", {
      gameId,
      userId: userInfo?.user_id,
    });
  };

  return (
    <div className="min-h-screen">
      <GameCanvas
        gameState={gameState}
        currentMultiplier={currentMultiplier}
        crashPoint={crashPoint}
        timeRemaining={timeRemaining}
      />
      <GameBet
        gameState={gameState}
        isConnected={isConnected}
        currentBet={currentBet}
        hasCashedOut={hasCashedOut}
        onPlaceBet={handlePlaceBet}
        onCashOut={handleCashOut}
      />
      <BetsList bets={bets} totalPool={totalPool} />
    </div>
  );
}
