"use client";

import React, { useEffect } from "react";
import { AlertTriangle, CheckCircle2, Trash2, X } from "lucide-react";

export interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "warning" | "brand" | "success";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const iconWrap =
    tone === "danger"
      ? "bg-rose-50 text-rose-600 ring-8 ring-rose-50/70"
      : tone === "warning"
        ? "bg-amber-50 text-amber-600 ring-8 ring-amber-50/70"
        : tone === "success"
          ? "bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/70"
          : "bg-[#FDF2F3] text-[#7B131E] ring-8 ring-[#FDF2F3]/70";

  const confirmBtn =
    tone === "danger"
      ? "bg-rose-600 hover:bg-rose-700 text-white shadow-sm shadow-rose-600/20"
      : tone === "warning"
        ? "bg-amber-600 hover:bg-amber-700 text-white shadow-sm shadow-amber-600/20"
        : tone === "success"
          ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20"
          : "bg-[#7B131E] hover:bg-[#961926] text-white shadow-sm shadow-rose-950/20";

  const Icon =
    tone === "danger"
      ? Trash2
      : tone === "success"
        ? CheckCircle2
        : AlertTriangle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[3px] transition-opacity"
        onClick={() => {
          if (!loading) onCancel();
        }}
      />
      <div className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
        <button
          type="button"
          disabled={loading}
          onClick={onCancel}
          aria-label="Close dialog"
          className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center pt-1">
          <div
            className={`h-12 w-12 rounded-2xl flex items-center justify-center ${iconWrap}`}
          >
            <Icon className="h-6 w-6" />
          </div>

          <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900">
            {title}
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 max-w-sm">
            {description}
          </p>
        </div>

        <div className="mt-6 flex items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="flex-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 py-2.5 text-xs font-semibold text-slate-700 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`flex-1 rounded-xl py-2.5 text-xs font-semibold disabled:opacity-60 transition-all ${confirmBtn}`}
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
