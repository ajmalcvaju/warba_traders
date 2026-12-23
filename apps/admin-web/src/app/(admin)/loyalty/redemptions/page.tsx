"use client";

import React, { useEffect, useState } from "react";
import { Info, CheckCircle2, XCircle, Banknote } from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import {
  processRedemptionServerSide,
  subscribeLiveRedemptions,
  type LiveRedemptionRecord,
} from "@/lib/firestore-live";
import { formatINR } from "@/lib/utils";

export default function CashRedemptionsPage() {
  const [requests, setRequests] = useState<LiveRedemptionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState("");
  const [utr, setUtr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeLiveRedemptions((rows) => {
      setRequests(rows);
      setLoading(false);
      const first = rows.find((r) => r.status === "pending") ?? rows[0];
      if (first) {
        setSelectedId((prev) => (rows.some((r) => r.id === prev) ? prev : first.id));
      }
    });
    return () => unsub();
  }, []);

  const selected = requests.find((r) => r.id === selectedId) ?? requests[0] ?? null;

  const handleProcess = async (decision: "paid" | "rejected") => {
    if (!selected) return;
    setBusy(true);
    setStatusMsg(null);
    const res = await processRedemptionServerSide({
      requestId: selected.id,
      decision,
      utrReference: utr.trim(),
      note: note.trim(),
    });
    setBusy(false);
    if (res.ok) {
      setStatusMsg(
        decision === "paid"
          ? `Marked ${formatINR(selected.amountPaise)} as PAID for ${selected.userName} and atomically updated their live wallet.`
          : `Redemption request for ${selected.userName} marked as REJECTED.`
      );
      setUtr("");
      setNote("");
    } else {
      setStatusMsg(`Error: ${res.error ?? "Could not process payout."}`);
    }
  };

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Live Cash Redemption Requests"
        description="Execute manual UPI, Bank, or Store Counter payouts and atomically update plumber wallets in Firestore."
        actions={
          <Badge variant="info">
            {requests.filter((r) => r.status === "pending").length} Pending Payouts
          </Badge>
        }
      />

      <div className="mb-5 rounded-2xl bg-blue-50 border border-blue-200 px-5 py-3.5 flex items-start gap-3">
        <Info className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-950">
          <strong>Manual Payout Governance:</strong> Transfer funds manually via UPI / Bank / Store Counter first, then enter the UTR / Receipt Reference below to debit the plumber&apos;s live wallet.
        </div>
      </div>

      {statusMsg && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {statusMsg}
        </div>
      )}

      {loading ? (
        <Card className="p-10 text-center text-xs text-slate-500">
          Loading live redemption requests from Firestore...
        </Card>
      ) : requests.length === 0 ? (
        <Card className="p-12 text-center">
          <Banknote className="h-8 w-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">No cash redemption requests yet</p>
          <p className="text-xs text-slate-500 mt-1">
            When plumbers request a cash payout from their mobile wallet, it will appear here in real time.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-5 divide-y divide-slate-100 overflow-hidden">
            {requests.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedId(r.id)}
                className={`w-full text-left px-5 py-3.5 flex items-center justify-between ${
                  selected?.id === r.id ? "bg-[#FDF2F3]/80" : "hover:bg-slate-50"
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">{r.userName}</div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    {r.payoutMethod} · {r.payoutDetail}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-extrabold text-[#7B131E] tabular-nums">
                    {formatINR(r.amountPaise)}
                  </div>
                  <Badge
                    variant={
                      r.status === "paid"
                        ? "success"
                        : r.status === "rejected"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {r.status}
                  </Badge>
                </div>
              </button>
            ))}
          </Card>

          {selected && (
            <Card className="lg:col-span-7 p-6">
              <h2 className="text-base font-bold text-slate-900">
                Payout for {selected.userName} · {formatINR(selected.amountPaise)}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Channel: <strong>{selected.payoutMethod}</strong> ({selected.payoutDetail})
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    UTR / Store Cash Receipt Reference
                  </label>
                  <input
                    value={utr}
                    onChange={(e) => setUtr(e.target.value)}
                    placeholder="e.g., UTR435190882114 or CASH-COUNTER-01"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono outline-none focus:border-[#7B131E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Admin Remarks (Optional)
                  </label>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional payout note"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#7B131E]"
                  />
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={busy || selected.status !== "pending"}
                    onClick={() => handleProcess("rejected")}
                    className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={busy || selected.status !== "pending"}
                    onClick={() => handleProcess("paid")}
                    className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {busy ? "Processing..." : `Confirm Paid (${formatINR(selected.amountPaise)})`}
                  </button>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
