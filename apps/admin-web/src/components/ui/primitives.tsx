import React from "react";
import { cn } from "@/lib/utils";
import { CheckCircle2, FlaskConical } from "lucide-react";
import { isFirebaseConfigured } from "@/lib/firebase";

type BadgeVariant =
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "gold";

const badgeStyles: Record<BadgeVariant, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200/80",
  brand: "bg-[#FDF2F3] text-[#7B131E] border-rose-200/80",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  warning: "bg-amber-50 text-amber-800 border-amber-200/80",
  danger: "bg-red-50 text-red-700 border-red-200/80",
  info: "bg-blue-50 text-blue-700 border-blue-200/80",
  gold: "bg-[#FEF8EC] text-[#9A6B19] border-amber-200/90",
};

export function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        badgeStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("warba-card rounded-2xl bg-white", className)}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
    </div>
  );
}

export function DevModeBanner() {
  if (isFirebaseConfigured) {
    return (
      <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200/90 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-900">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
          <span>
            <strong>Live Backend Active:</strong> Connected to Firebase project{" "}
            <code className="font-mono font-semibold">warba-traders</code> &amp; Cloudinary signed media.
          </span>
        </div>
        <span className="hidden sm:inline-block rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
          LIVE_FIRESTORE
        </span>
      </div>
    );
  }
  return (
    <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-amber-200/90 bg-amber-50/80 px-3.5 py-2 text-xs text-amber-900">
      <div className="flex items-center gap-2">
        <FlaskConical className="h-3.5 w-3.5 text-amber-700 shrink-0" />
        <span>
          <strong>Local Development Mode:</strong> Configure Firebase keys in <code>.env.local</code> to switch to live Firestore.
        </span>
      </div>
      <span className="hidden sm:inline-block rounded-md bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
        LOCAL_MODE
      </span>
    </div>
  );
}
