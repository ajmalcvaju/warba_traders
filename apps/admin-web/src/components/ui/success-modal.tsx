"use client";

import React, { useEffect } from "react";
import { CheckCircle2, X } from "lucide-react";

export interface SuccessModalProps {
  open: boolean;
  title: string;
  description: string;
  buttonLabel?: string;
  secondaryLabel?: string;
  onSecondary?: () => void;
  onClose: () => void;
}

export function SuccessModal({
  open,
  title,
  description,
  buttonLabel = "OK, Done",
  secondaryLabel,
  onSecondary,
  onClose,
}: SuccessModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[3px] transition-opacity"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center pt-1">
          <div className="h-14 w-14 rounded-2xl flex items-center justify-center bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/70">
            <CheckCircle2 className="h-7 w-7" />
          </div>

          <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900">
            {title}
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 max-w-sm">
            {description}
          </p>
        </div>

        <div className="mt-6 flex items-center gap-2.5">
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="flex-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              {secondaryLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 text-xs font-semibold shadow-sm shadow-emerald-600/20 transition-all cursor-pointer"
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
