"use client";

import { useState, useEffect, useRef, useCallback } from "react";

/**
 * 倒计时时间格式
 */
export interface CountdownTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  milliseconds: number;
  totalSeconds: number;
  totalMilliseconds: number;
  formattedDays: string;
  formattedHours: string;
  formattedMinutes: string;
  formattedSeconds: string;
  formattedMilliseconds: string;
}

/**
 * 倒计时配置
 */
export interface UseCountdownOptions {
  /** 倒计时秒数 */
  seconds?: number;
  /** 倒计时结束日期 */
  endDate?: Date | string | number;
  /** 是否自动开始（默认：true） */
  autoStart?: boolean;
  /** 倒计时完成回调 */
  onComplete?: () => void;
  /** 是否启用毫秒级精度（默认：false）。启用后每帧都会更新毫秒数，关闭则仅在秒数变化时更新 */
  enableMilliseconds?: boolean;
}

/**
 * 数字补零（2位）
 */
function padZero(num: number): string {
  return num.toString().padStart(2, "0");
}

/**
 * 毫秒补零（3位）
 */
function padMilliseconds(num: number): string {
  return num.toString().padStart(3, "0");
}

/**
 * 毫秒转时间格式
 */
function millisecondsToTime(totalMilliseconds: number): CountdownTime {
  if (totalMilliseconds <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      milliseconds: 0,
      totalSeconds: 0,
      totalMilliseconds: 0,
      formattedDays: "00",
      formattedHours: "00",
      formattedMinutes: "00",
      formattedSeconds: "00",
      formattedMilliseconds: "000",
    };
  }

  const totalSeconds = Math.floor(totalMilliseconds / 1000);
  const milliseconds = totalMilliseconds % 1000;
  
  const days = Math.floor(totalSeconds / (24 * 3600));
  const hours = Math.floor((totalSeconds % (24 * 3600)) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    milliseconds,
    totalSeconds,
    totalMilliseconds,
    formattedDays: padZero(days),
    formattedHours: padZero(hours),
    formattedMinutes: padZero(minutes),
    formattedSeconds: padZero(seconds),
    formattedMilliseconds: padMilliseconds(milliseconds),
  };
}

/**
 * 秒数转时间格式（兼容旧版本）
 */
function secondsToTime(totalSeconds: number): CountdownTime {
  return millisecondsToTime(totalSeconds * 1000);
}

/**
 * 计算剩余时间（基于结束日期，毫秒级精度）
 */
function calculateTimeLeft(endDate: Date | string | number): CountdownTime {
  const end = typeof endDate === "string" || typeof endDate === "number"
    ? new Date(endDate)
    : endDate;

  const now = new Date().getTime();
  const target = end.getTime();
  const difference = target - now;

  if (difference <= 0) {
    return millisecondsToTime(0);
  }

  return millisecondsToTime(difference);
}

/**
 * 倒计时 Hook（基于 requestAnimationFrame + 绝对时间差计算）
 * 
 * 实现原理（参考 antd Statistic.Countdown）：
 * - 使用 requestAnimationFrame 实现流畅的高频更新（约60fps）
 * - 基于绝对时间差计算（endTime - Date.now()），避免累积误差
 * - 秒级精度模式：自动节流，仅在秒数变化时更新状态
 * - 毫秒级精度模式：每帧更新，确保毫秒数连贯变化（999→998→997...）
 * 
 * @param options - 配置选项
 * @returns 倒计时状态和控制方法
 * 
 * @example
 * // 秒级精度倒计时
 * const countdown = useCountdown({ seconds: 60 });
 * 
 * @example
 * // 毫秒级精度倒计时
 * const countdown = useCountdown({ 
 *   seconds: 10, 
 *   enableMilliseconds: true 
 * });
 * console.log(countdown.timeLeft.formattedMilliseconds); // "999", "998", "997"...
 */
export function useCountdown(options: UseCountdownOptions = {}) {
  const {
    seconds: initialSeconds,
    endDate: initialEndDate,
    autoStart = true,
    onComplete,
    enableMilliseconds = false,
  } = options;

  const [isRunning, setIsRunning] = useState(autoStart);
  const [isPaused, setIsPaused] = useState(false);
  const [timeLeft, setTimeLeft] = useState<CountdownTime>(() => {
    if (initialEndDate) {
      return calculateTimeLeft(initialEndDate);
    }
    if (initialSeconds !== undefined) {
      return secondsToTime(initialSeconds);
    }
    return secondsToTime(0);
  });

  const rafIdRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  const hasCompletedRef = useRef(false);
  const startSecondsRef = useRef(initialSeconds);
  const startEndDateRef = useRef(initialEndDate);
  const endTimeRef = useRef<number>(0); // 倒计时结束的绝对时间戳

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const start = useCallback(() => {
    setIsRunning(true);
    setIsPaused(false);
    hasCompletedRef.current = false;
    
    if (startEndDateRef.current) {
      const targetDate = typeof startEndDateRef.current === "string" || typeof startEndDateRef.current === "number"
        ? new Date(startEndDateRef.current)
        : startEndDateRef.current;
      endTimeRef.current = targetDate.getTime();
    } else if (startSecondsRef.current !== undefined) {
      endTimeRef.current = Date.now() + startSecondsRef.current * 1000;
    }
  }, []);

  const pause = useCallback(() => {
    setIsPaused(true);
    setIsRunning(false);
  }, []);

  const resume = useCallback(() => {
    if (isPaused && timeLeft.totalMilliseconds > 0) {
      setIsPaused(false);
      setIsRunning(true);
      endTimeRef.current = Date.now() + timeLeft.totalMilliseconds;
    }
  }, [isPaused, timeLeft.totalMilliseconds]);

  const reset = useCallback(() => {
    setIsRunning(false);
    setIsPaused(false);
    hasCompletedRef.current = false;

    if (startEndDateRef.current) {
      setTimeLeft(calculateTimeLeft(startEndDateRef.current));
    } else if (startSecondsRef.current !== undefined) {
      setTimeLeft(secondsToTime(startSecondsRef.current));
    } else {
      setTimeLeft(secondsToTime(0));
    }
  }, []);

  const restart = useCallback(() => {
    reset();
    requestAnimationFrame(() => {
      start();
    });
  }, [reset, start]);

  const setSeconds = useCallback((seconds: number) => {
    startSecondsRef.current = seconds;
    startEndDateRef.current = undefined;
    setTimeLeft(secondsToTime(seconds));
    hasCompletedRef.current = false;
    
    if (isRunning && !isPaused) {
      endTimeRef.current = Date.now() + seconds * 1000;
    }
  }, [isRunning, isPaused]);

  const setEndDate = useCallback((endDate: Date | string | number) => {
    startEndDateRef.current = endDate;
    startSecondsRef.current = undefined;
    setTimeLeft(calculateTimeLeft(endDate));
    hasCompletedRef.current = false;
    
    if (isRunning && !isPaused) {
      const targetDate = typeof endDate === "string" || typeof endDate === "number"
        ? new Date(endDate)
        : endDate;
      endTimeRef.current = targetDate.getTime();
    }
  }, [isRunning, isPaused]);

  useEffect(() => {
    if (!isRunning || isPaused) {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      return;
    }
    let lastSecond = -1;
    const updateCountdown = () => {
      const now = Date.now();
      const remaining = Math.max(0, endTimeRef.current - now);
      if (remaining <= 0) {
        setTimeLeft(millisecondsToTime(0));
        setIsRunning(false);
        
        if (!hasCompletedRef.current) {
          hasCompletedRef.current = true;
          onCompleteRef.current?.();
        }
        return;
      }
      if (enableMilliseconds) {
        setTimeLeft(millisecondsToTime(remaining));
      } else {
        const currentSecond = Math.floor(remaining / 1000);
        if (currentSecond !== lastSecond) {
          lastSecond = currentSecond;
          setTimeLeft(millisecondsToTime(remaining));
        }
      }
      rafIdRef.current = requestAnimationFrame(updateCountdown);
    };
    rafIdRef.current = requestAnimationFrame(updateCountdown);
    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [isRunning, isPaused, enableMilliseconds]);

  return {
    timeLeft,
    isRunning,
    isPaused,
    isCompleted: timeLeft.totalMilliseconds === 0 && hasCompletedRef.current,
    start,
    pause,
    resume,
    reset,
    restart,
    setSeconds,
    setEndDate,
  };
}

/**
 * 简化的秒数倒计时 Hook
 */
export function useCountdownSeconds(
  initialSeconds: number,
  options?: Omit<UseCountdownOptions, "seconds" | "endDate">
) {
  return useCountdown({ ...options, seconds: initialSeconds });
}

/**
 * 简化的日期倒计时 Hook
 */
export function useCountdownDate(
  endDate: Date | string | number,
  options?: Omit<UseCountdownOptions, "seconds" | "endDate">
) {
  return useCountdown({ ...options, endDate });
}

