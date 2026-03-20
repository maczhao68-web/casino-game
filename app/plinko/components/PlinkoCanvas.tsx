"use client"

import { useEffect, useRef, useState } from 'react';
import { PixiApp } from '../lib/PixiApp';
import { Table } from '../lib/Table';
import { CANVAS_CONFIG, PAYOUT_TABLE, RiskLevel } from '../lib/constants';

interface DropResult {
  path: string;
  position: number;
  payout: number;
}

interface PlinkoCanvasProps {
  rows: number;
  riskLevel: RiskLevel;
  onDrop?: (result: DropResult) => void;
}

export default function PlinkoCanvas({ rows, riskLevel, onDrop }: PlinkoCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PixiApp | null>(null);
  const tableRef = useRef<Table | null>(null);
  const animationFrameRef = useRef<number>(0);

  useEffect(() => {
    if (!canvasRef.current) return;

    // 创建 PixiApp
    const app = new PixiApp({
      width: CANVAS_CONFIG.width,
      height: CANVAS_CONFIG.height,
      backgroundColor: CANVAS_CONFIG.backgroundColor,
      resolution: CANVAS_CONFIG.resolution,
      autoDensity: CANVAS_CONFIG.autoDensity,
      antialias: CANVAS_CONFIG.antialias
    });

    appRef.current = app;

    // 检查初始化完成
    if (!app.view || !app.initialized) {
      console.error('PixiApp 初始化失败');
      return;
    }

    // 获取赔付表
    const payouts = PAYOUT_TABLE[riskLevel][rows];

    // 创建游戏桌面
    const table = new Table(app, rows, payouts);
    tableRef.current = table;

    app.stage.addChild(table);
    canvasRef.current.appendChild(app.view);

    // 渲染循环
    const animate = () => {
      table.update();
      app.render();
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    // 清理
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (tableRef.current) {
        tableRef.current.destroy();
      }
      if (appRef.current) {
        appRef.current.destroy();
      }
    };
  }, []);

  // 当行数或风险等级改变时，重置桌面
  useEffect(() => {
    if (tableRef.current && riskLevel in PAYOUT_TABLE) {
      const payouts = PAYOUT_TABLE[riskLevel][rows];
      if (payouts) {
        tableRef.current.reset(rows, payouts);
      }
    }
  }, [rows, riskLevel]);

  // 暴露 dropBall 方法
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space' && tableRef.current) {
        dropBall();
      }
    };

    window.addEventListener('keypress', handleKeyPress);
    return () => window.removeEventListener('keypress', handleKeyPress);
  }, [rows]);

  const dropBall = (customPath?: number[], audioCallbacks?: {
    onPinCollision?: () => void;
    onBallLanded?: () => void;
  }) => {
    if (!tableRef.current) return;

    // 如果没有提供自定义路径，生成随机路径
    const path = customPath || Array.from({ length: rows }, () => Math.random() > 0.5 ? 1 : 0);

    // 添加球体并监听落定事件
    const ball = tableRef.current.addBall({
      path,
      onSettled: (result) => {
        // 球体落定时调用回调
        onDrop?.(result);
        
        // 清理球体
        tableRef.current?.removeBall(ball);
      },
      onPinCollision: audioCallbacks?.onPinCollision,
      onBallLanded: audioCallbacks?.onBallLanded
    });
  };

  // 将 dropBall 暴露给父组件
  useEffect(() => {
    if (canvasRef.current) {
      (canvasRef.current as any).dropBall = dropBall;
    }
  }, [rows, riskLevel]);

  return (
    <div 
      ref={canvasRef} 
      className="flex items-center justify-center w-full h-full bg-[#1c1c1e] rounded-xl overflow-hidden shadow-2xl"
      style={{ 
        width: '100%', 
        maxWidth: CANVAS_CONFIG.width,
        height: CANVAS_CONFIG.height,
        margin: '0 auto',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        imageRendering: 'crisp-edges',
        WebkitFontSmoothing: 'antialiased'
      }}
    />
  );
}
