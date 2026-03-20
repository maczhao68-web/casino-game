/**
 * 色块组件
 */
import Image from "next/image";
import {
  getColorClass,
  getColorType,
  ColorType,
  getColorIcon,
} from "../lib/double/constants";
import { cn } from "@/app/lib/utils";

interface ColorBlockProps {
  value: number;
  isResult?: boolean;
  isRolling?: boolean;
  size?: "small" | "normal" | "large";
  className?: string;
}

export default function ColorBlock({
  value,
  isResult = false,
  isRolling = false,
  size,
  className,
}: ColorBlockProps) {
  const colorType = getColorType(value);
  const colorClass = getColorClass(value, size);
  const icon = getColorIcon(value);

  return (
    <div
      className={cn(
        `w-20 aspect-square rounded-xl brightness-75 flex items-center justify-center font-bold text-white transition-all duration-300
      `,
        {
          "brightness-90": isRolling,
        },
        {
          "brightness-100": isResult,
          "relative overflow-hidden": colorType === ColorType.WHITE,
        },
        {
          "w-7.5 rounded-md": size === "small",
        },
        colorClass,
        className
      )}
    >
      {colorType === ColorType.WHITE ? (
        <div
          className={cn(
            "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-7.5 flex items-center justify-center",
            {
              "size-4 rounded-md": size === "small",
            }
          )}
        >
          <Image
            src={icon}
            alt="color icon"
            fill
            objectFit="cover"
            quality={100}
          />
        </div>
      ) : (
        <div
          className={cn(
            "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-7.5 flex items-center justify-center",
            {
              "size-4 rounded-md": size === "small",
            }
          )}
        >
          <Image
            src={icon}
            alt="color icon"
            fill
            objectFit="cover"
            quality={100}
          />
        </div>
      )}
    </div>
  );
}
