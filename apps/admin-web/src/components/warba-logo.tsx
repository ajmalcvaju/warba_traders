import React from "react";
import { cn } from "@/lib/utils";

interface WarbaLogoProps {
  size?: number;
  className?: string;
  showText?: boolean;
  subtitle?: string;
  inverted?: boolean;
}

export function WarbaLogo({
  size = 38,
  className,
  showText = false,
  subtitle,
  inverted = false,
}: WarbaLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-3 select-none", className)}>
      <div
        className={cn(
          "rounded-xl flex items-center justify-center shrink-0 shadow-sm",
          inverted ? "bg-white p-1.5" : "bg-[#7B131E] p-1"
        )}
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 120 120" className="w-full h-full" aria-label="WARBA TRADERS Logo">
          <defs>
            <clipPath id="warba-emblem-clip">
              <circle cx="60" cy="60" r="54" />
            </clipPath>
          </defs>
          <g clipPath="url(#warba-emblem-clip)">
            <circle cx="60" cy="60" r="54" fill="#7B131E" />
            <path d="M60 12L104 54V82L60 40L16 82V54L60 12Z" fill="#FFFFFF" />
            <path d="M60 46L96 81V114H24V81L60 46Z" fill="#7B131E" />
            <path d="M60 60L100 99V106L60 67L20 106V99L60 60Z" fill="#FFFFFF" />
            <path d="M60 74L92 106V114H28V106L60 74Z" fill="#FFFFFF" />
          </g>
        </svg>
      </div>
      {showText && (
        <div className="leading-tight">
          <div
            className={cn(
              "font-bold tracking-tight text-sm",
              inverted ? "text-white" : "text-slate-900"
            )}
          >
            WARBA <span className="font-normal">TRADERS</span>
          </div>
          {subtitle && (
            <div
              className={cn(
                "text-[11px] font-medium",
                inverted ? "text-rose-200/90" : "text-slate-500"
              )}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
