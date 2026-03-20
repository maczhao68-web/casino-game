"use client";

import React, { useEffect, useRef } from "react";
import {
  drawCurve,
  drawFillArea,
  drawRocket,
  calculateRocketAngle,
  calculateAxisRange,
  calculateCurvePoints,
  calculateRocketTarget,
  smoothUpdateRocketPosition,
  type AxisConfig,
} from "../utils/canvasDrawUtils";

interface GameCanvasProps {
  gameState: "WAITING" | "IN_PROGRESS" | "CRASHED";
  currentMultiplier: number;
  crashPoint: number | null;
  timeRemaining: number;
}

// 常量
const K = 0.00006;

function GameCanvas({
  gameState,
  currentMultiplier,
  crashPoint,
  timeRemaining,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const rocketPosRef = useRef({ x: 0, y: 0 });
  
  // 使用 ref 存储图片对象，避免触发重渲染
  const normalRocketImgRef = useRef<HTMLImageElement | null>(null);
  const crashedRocketImgRef = useRef<HTMLImageElement | null>(null);
  
  // 使用 ref 存储最新值，避免在动画循环中创建闭包
  const stateRef = useRef({ gameState, currentMultiplier, crashPoint });
  
  useEffect(() => {
    stateRef.current = { gameState, currentMultiplier, crashPoint };
  }, [gameState, currentMultiplier, crashPoint]);

  // ===== 辅助函数（抽取到组件内，React 19 会自动收集依赖）=====
  
  // 创建坐标轴配置
  const createAxisConfig = (width: number, height: number): AxisConfig => ({
    axisMarginLeft: 0,
    axisMarginBottom: 0,
    axisMarginTop: 0,
    axisMarginRight: 0,
    axisLineY: height,
    axisLineX: 0,
    axisLineEndX: width,
  });

  // 计算经过时间
  const calculateElapsed = (multiplier: number): number => {
    return Math.log(Math.max(multiplier, 1.01)) / K / 1000;
  };

  // 获取倍数颜色
  const getMultiplierColor = () => {
    if (gameState === "CRASHED") return "#FF3E3E";
    if (currentMultiplier >= 10) return "#FFD700";
    if (currentMultiplier >= 5) return "#FFA500";
    if (currentMultiplier >= 2) return "#ABFD2B";
    return "#ABFD2B";
  };

  // 预加载图片 - 只在客户端运行一次
  useEffect(() => {
    const normalImg = new Image();
    const crashedImg = new Image();
    normalImg.src = "/socket.png";
    crashedImg.src = "/socket-fail.png";
    
    normalRocketImgRef.current = normalImg;
    crashedRocketImgRef.current = crashedImg;
  }, []);

  // 初始化 canvas - 只运行一次
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 更新 canvas 尺寸
    const updateCanvasSize = () => {
      const width = (canvas.width = canvas.offsetWidth * 2);
      const height = (canvas.height = canvas.offsetHeight * 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(2, 2);
      return { width: width / 2, height: height / 2 };
    };

    // 绘制游戏场景
    const renderScene = (
      currentState: "WAITING" | "IN_PROGRESS" | "CRASHED",
      currentMult: number,
      width: number,
      height: number,
      useSmooth: boolean = true
    ) => {
      ctx.clearRect(0, 0, width * 2, height * 2);

      const axisConfig = createAxisConfig(width, height);
      const elapsed = calculateElapsed(currentMult);

      // 计算火箭位置
      if (useSmooth) {
        const { heightSpeed, widthSpeed } = calculateAxisRange(
          { gameState: currentState, currentMultiplier: currentMult, elapsed },
          axisConfig,
          width
        );

        const targetPos = calculateRocketTarget(
          elapsed,
          currentMult,
          axisConfig,
          heightSpeed,
          widthSpeed
        );

        rocketPosRef.current = smoothUpdateRocketPosition(
          rocketPosRef.current,
          targetPos
        );
      }

      // 绘制曲线和填充
      const curvePoints = calculateCurvePoints(rocketPosRef.current, axisConfig);
      drawCurve(ctx, curvePoints, currentState);
      drawFillArea(ctx, curvePoints, axisConfig.axisLineY, currentState);

      // 绘制火箭
      const rocketImg = currentState === "CRASHED" 
        ? crashedRocketImgRef.current 
        : normalRocketImgRef.current;
        
      if (rocketImg) {
        const angle = calculateRocketAngle(curvePoints);
        drawRocket(ctx, rocketImg, rocketPosRef.current, angle, currentState);
      }
    };

    let size = updateCanvasSize();

    // 动画函数
    const animate = () => {
      const { gameState: currentState, currentMultiplier: currentMult } = stateRef.current;
      
      if (currentState !== "IN_PROGRESS") {
        animationRef.current = null;
        return;
      }

      renderScene(currentState, currentMult, size.width, size.height, true);
      animationRef.current = requestAnimationFrame(animate);
    };

    // Resize 处理
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const wasAnimating = animationRef.current !== null;
        
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current);
          animationRef.current = null;
        }

        size = updateCanvasSize();
        const { gameState: currentState, currentMultiplier: currentMult } = stateRef.current;

        if (currentState === "WAITING") {
          rocketPosRef.current = { x: 0, y: size.height };
          ctx.clearRect(0, 0, size.width * 2, size.height * 2);
        } else if (currentState === "IN_PROGRESS" || currentState === "CRASHED") {
          // Resize时重新计算火箭位置（不使用平滑）
          const elapsed = calculateElapsed(currentMult);
          const axisConfig = createAxisConfig(size.width, size.height);
          
          const { heightSpeed, widthSpeed } = calculateAxisRange(
            { gameState: currentState, currentMultiplier: currentMult, elapsed },
            axisConfig,
            size.width
          );

          const targetPos = calculateRocketTarget(
            elapsed,
            currentMult,
            axisConfig,
            heightSpeed,
            widthSpeed
          );

          rocketPosRef.current = targetPos;
          renderScene(currentState, currentMult, size.width, size.height, false);
        }

        if (wasAnimating && currentState === "IN_PROGRESS") {
          animationRef.current = requestAnimationFrame(animate);
        }
      }, 100);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvas);

    return () => {
      resizeObserver.disconnect();
      clearTimeout(resizeTimer);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []); // React 19 会自动追踪 createAxisConfig 和 calculateElapsed 的依赖

  // 处理游戏状态变化
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width / 2;
    const height = canvas.height / 2;

    // 绘制游戏场景
    const renderGameScene = (
      state: "IN_PROGRESS" | "CRASHED",
      multiplier: number,
      useSmooth: boolean = false
    ) => {
      ctx.clearRect(0, 0, width * 2, height * 2);
      
      const axisConfig = createAxisConfig(width, height);
      
      if (useSmooth) {
        const elapsed = calculateElapsed(multiplier);
        const { heightSpeed, widthSpeed } = calculateAxisRange(
          { gameState: state, currentMultiplier: multiplier, elapsed },
          axisConfig,
          width
        );

        const targetPos = calculateRocketTarget(
          elapsed,
          multiplier,
          axisConfig,
          heightSpeed,
          widthSpeed
        );

        rocketPosRef.current = smoothUpdateRocketPosition(
          rocketPosRef.current,
          targetPos
        );
      }

      const curvePoints = calculateCurvePoints(rocketPosRef.current, axisConfig);
      drawCurve(ctx, curvePoints, state);
      drawFillArea(ctx, curvePoints, axisConfig.axisLineY, state);

      const rocketImg = state === "CRASHED" 
        ? crashedRocketImgRef.current 
        : normalRocketImgRef.current;
        
      if (rocketImg) {
        const angle = calculateRocketAngle(curvePoints);
        drawRocket(ctx, rocketImg, rocketPosRef.current, angle, state);
      }
    };

    // 根据游戏状态执行相应操作
    if (gameState === "WAITING") {
      // 停止动画，重置火箭位置
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      rocketPosRef.current = { x: 0, y: height };
      ctx.clearRect(0, 0, width * 2, height * 2);
      
    } else if (gameState === "IN_PROGRESS") {
      // 开始动画
      if (!animationRef.current) {
        const animate = () => {
          const { gameState: currentState, currentMultiplier: currentMult } = stateRef.current;
          
          if (currentState !== "IN_PROGRESS") {
            animationRef.current = null;
            return;
          }

          renderGameScene(currentState, currentMult, true);
          animationRef.current = requestAnimationFrame(animate);
        };
        
        animationRef.current = requestAnimationFrame(animate);
      }
      
    } else if (gameState === "CRASHED") {
      // 停止动画，绘制崩溃状态（保持火箭在最后位置）
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      
      renderGameScene(gameState, currentMultiplier, false);
    }
  }, [gameState, currentMultiplier]); // React 19 会自动追踪 createAxisConfig 等函数的依赖

  return (
    <div
      className="relative h-[670px]"
      style={{
        backgroundImage:
          gameState === "IN_PROGRESS"
            ? "linear-gradient(180deg, #1C1E21 0%, #252C1B 100%)"
            : gameState === "CRASHED"
            ? "linear-gradient(180deg, #1C1E21 0%, #291E1E 100%)"
            : "linear-gradient(180deg, #1C1E21 0%, #222427 100%)",
      }}
    >
      <div className="h-full w-full">
        <canvas ref={canvasRef} className="h-full w-full" />
        {gameState !== "WAITING" ? (
          <div className="absolute left-1/2 -translate-x-1/2 text-[100px] top-25">
            <div
              className={`font-averta-extrabold ${
                gameState === "IN_PROGRESS" ? "pulse" : ""
              } ${gameState === "CRASHED" ? "crashed" : ""}`}
              style={{ color: getMultiplierColor() }}
            >
              {currentMultiplier.toFixed(2)}x
            </div>
          </div>
        ) : (
          <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 text-center">
            <div className="text-[50px] font-averta-extrabold">
              {(timeRemaining / 1000).toFixed(1)}s
            </div>
            <p className="text-base text-white/50">New round starting...</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default GameCanvas;
