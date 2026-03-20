"use client";

import { useState, useEffect, useRef, Fragment, useMemo } from "react";
import ColorBlock from "./ColorBlock";
import {
  COLOR_SEQUENCE,
  GameStatus,
  createColorPositionMap,
} from "../lib/double/constants";
import type { CountdownTime } from "../hooks/useCountdown";
import { cn } from "@/app/lib/utils";
import Image from "next/image";

interface RollingAreaProps {
  status: GameStatus;
  resultValue?: number;
  countdown: CountdownTime;
}

export default function RollingArea({
  status,
  resultValue,
  countdown,
}: RollingAreaProps) {
  const [scrollPosition, setScrollPosition] = useState(
    -((2 * COLOR_SEQUENCE.length + 7) * 84 + 40)
  );
  const [isAnimating, setIsAnimating] = useState(false);
  const [finalResultIndex, setFinalResultIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const extendedSequence = Array(9).fill(COLOR_SEQUENCE).flat();
  useEffect(() => {
    if (status === GameStatus.PROGRESS && resultValue !== undefined) {
      setIsAnimating(true);
      const blockActualSize = 80;
      const gap = 4;
      const blockWidth = blockActualSize + gap;
      const colorPositionMap = createColorPositionMap();
      const positionInSequence = colorPositionMap.get(resultValue) ?? 0;
      const targetRound = 7;
      const resultIndexInExtended =
        targetRound * COLOR_SEQUENCE.length + positionInSequence;
      setFinalResultIndex(resultIndexInExtended);
      const targetPosition = -(
        resultIndexInExtended * blockWidth +
        blockActualSize / 2
      );
      setScrollPosition(() => targetPosition);
      setTimeout(() => {
        setIsAnimating(false);
      }, 7000);
    } else if (status === GameStatus.START) {
      const blockActualSize = 80;
      const gap = 4;
      const blockWidth = blockActualSize + gap;
      const startRound = 2;
      const startPosition = startRound * COLOR_SEQUENCE.length + 7;
      setScrollPosition(-(startPosition * blockWidth + blockActualSize / 2));
      setIsAnimating(false);
      setFinalResultIndex(-1);
    }
  }, [status, resultValue]);

  const remainTime = useMemo(() => {
    return countdown.totalMilliseconds / 1000;
  }, [countdown]);

  return (
    <div className="w-full overflow-hidden">
      <div className="mt-8 text-3xl capitalize text-center">
        <span
          className={cn("text-white", {
            "text-[#ABFD2B]": status === GameStatus.ENDED,
          })}
        >
          {status === GameStatus.START
            ? `Rolling in ${remainTime.toFixed(1)}s...`
            : status === GameStatus.PROGRESS
            ? "Rolling..."
            : "Rolled"}
        </span>
      </div>
      <div
        className="relative mt-10 h-35 flex items-center w-full"
        style={{
          mask: `linear-gradient(90deg, rgba(217, 217, 217, 0.00) 0%, #D9D9D9 50%, rgba(217, 217, 217, 0.00) 100%)`,
        }}
      >
        <div
          ref={containerRef}
          className="absolute left-1/2 top-1/2 flex gap-1 items-center transition-transform"
          style={{
            transform: `translateX(${scrollPosition}px) translateY(-50%)`,
            transitionDuration: isAnimating ? "7s" : "1s",
            transitionTimingFunction: isAnimating
              ? "cubic-bezier(0,0,.53,1)"
              : "ease-out",
          }}
        >
          {extendedSequence.map((value, index) => (
            <Fragment key={`${value}-${index}`}>
              <ColorBlock
                value={value}
                isRolling={isAnimating}
                isResult={
                  status === GameStatus.ENDED && index === finalResultIndex
                }
              />
            </Fragment>
          ))}
        </div>
        <div className="absolute left-1/2 top-0 bottom-0 w-4 -translate-x-1/2 z-20">
          <Image
            src={"/pointer.png"}
            fill
            objectFit="cover"
            alt="pointer"
          />
        </div>
      </div>
      <div className="relative mt-20 h-1 bg-white/10 overflow-hidden rounded-full">
        {/* {status === GameStatus.START && (
          <LinearProgress
            value={Number((remainTime * 10).toFixed(2))}
            variant="determinate"
            sx={{
              backgroundColor: "transparent",
            }}
          />
        )} */}
      </div>
      <div className="mt-16 mb-22 px-10 overflow-hidden">
        <h3 className="text-white/50 text-xl capitalize">Recent Rolls</h3>
        <div className="mt-4 flex gap-0.5">
          {[3, 3, 10, 0, 1, 13, 8, 2, 4, 12, 11, 11, 12, 6, 6, 1, 7].map(
            (value, index) => (
              <Fragment key={index}>
                <ColorBlock
                  value={value}
                  size="small"
                  className="brightness-100"
                />
              </Fragment>
            )
          )}
        </div>
      </div>
    </div>
  );
}
