"use client";

import React, { useEffect, useState } from "react";
import { Info, CheckCircle2, XCircle, Banknote, BellRing, X } from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  invalidateLiveCache,
  processRedemptionServerSide,
  subscribeLiveRedemptions,
  type LiveRedemptionRecord,
} from "@/lib/firestore-live";
import { formatINR } from "@/lib/utils";

export default function CashRedemptionsPage() {
  const [requests, setRequests] = useState<LiveRedemptionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "paid" | "rejected"
  >("all");
  const [selectedId, setSelectedId] = useState("");
  const [utr, setUtr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDecision, setConfirmDecision] = useState<
    "paid" | "rejected" | null
  >(null);
  const [resultPopup, setResultPopup] = useState<{
    tone: "success" | "danger";
    title: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    const unsub = subscribeLiveRedemptions((rows) => {
      setRequests(rows);
      setLoading(false);
      const first = rows.find((r) => r.status === "pending") ?? rows[0];
      if (first) {
        setSelectedId((prev) =>
          rows.some((r) => r.id === prev) ? prev : first.id
        );
      }
    });
    return () => unsub();
  }, []);

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const paidCount = requests.filter((r) => r.status === "paid").length;
  const rejectedCount = requests.filter((r) => r.status === "rejected").length;

  const filteredRequests = requests.filter((r) =>
    statusFilter === "all" ? true : r.status === statusFilter
  );

  const selected =
    filteredRequests.find((r) => r.id === selectedId) ??
    filteredRequests[0] ??
    null;

  const handleProcess = async (decision: "paid" | "rejected") => {
    if (!selected) return;
    setBusy(true);
    const res = await processRedemptionServerSide({
      requestId: selected.id,
      decision,
      utrReference: utr.trim(),
      note: note.trim(),
    });
    setBusy(false);
    setConfirmDecision(null);

    if (res.ok) {
      invalidateLiveCache("redemptions", "wallets");
      setResultPopup(
        decision === "paid"
          ? {
              tone: "success",
              title: "Cash Payout Confirmed & Plumber Notified!",
              message: `${formatINR(selected.amountPaise)} has been marked as PAID for ${selected.userName} (${selected.payoutMethod}). Their wallet was debited atomically and a live notification has been sent to their mobile app.`,
            }
          : {
              tone: "danger",
              title: "Cash Redemption Declined",
              message: `The ${formatINR(selected.amountPaise)} payout request for ${selected.userName} was rejected and a live notification was sent to their mobile app.`,
            }
      );
      setUtr("");
      setNote("");
    } else {
      setResultPopup({
        tone: "danger",
        title: "Payout Processing Failed",
        message: res.error ?? "Could not process payout. Please try again.",
      });
    }
  };

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Live Cash Redemption Requests"
        description="Execute manual UPI or Store Counter payouts, atomically update plumber wallets, and send instant mobile notifications."
        actions={<Badge variant="info">{pendingCount} Pending Payouts</Badge>}
      />

      <div className="mb-5 rounded-2xl bg-blue-50 border border-blue-200 px-5 py-3.5 flex items-start gap-3">
        <Info className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-950">
          <strong>Manual Payout Governance:</strong> Transfer funds manually via UPI / Store Counter first, then enter the UTR / Receipt Reference below to debit the plumber&apos;s live wallet and send them an instant payout notification.
        </div>
      </div>

      {loading ? (
        <Card className="p-10 text-center text-xs text-slate-500">
          Loading live redemption requests from Firestore...
        </Card>
      ) : requests.length === 0 ? (
        <Card className="p-12 text-center">
          <Banknote className="h-8 w-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">
            No cash redemption requests yet
          </p>
          <p className="text-xs text-slate-500 mt-1">
            When plumbers request a cash payout from their mobile wallet, it will appear here in real time.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-5 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900">
                  Redemption Queue ({filteredRequests.length})
                </span>
                <Badge variant="success">Live Firestore</Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["all", `All (${requests.length})`],
                    ["pending", `Pending (${pendingCount})`],
                    ["paid", `Paid (${paidCount})`],
                    ["rejected", `Rejected (${rejectedCount})`],
                  ] as const
                ).map(([val, label]) => {
                  const active = statusFilter === val;
                  const activeTone =
                    val === "paid"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : val === "pending"
                        ? "bg-amber-50 text-amber-800 border-amber-200"
                        : val === "rejected"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-[#FDF2F3] text-[#7B131E] border-rose-200";
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setStatusFilter(val)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors ${
                        active
                          ? activeTone
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredRequests.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No {statusFilter} redemption requests found.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredRequests.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    className={`w-full text-left px-5 py-3.5 flex items-center justify-between ${
                      selected?.id === r.id ? "bg-[#FDF2F3]/80" : "hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {r.userName}
                      </div>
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
              </div>
            )}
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
                    onClick={() => setConfirmDecision("rejected")}
                    className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={busy || selected.status !== "pending"}
                    onClick={() => setConfirmDecision("paid")}
                    className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {busy
                      ? "Processing..."
                      : `Confirm Paid (${formatINR(selected.amountPaise)})`}
                  </button>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      <ConfirmModal
        open={confirmDecision !== null && selected !== null}
        title={
          confirmDecision === "paid"
            ? `Confirm Cash Payout (${formatINR(selected?.amountPaise ?? 0)})?`
            : "Reject Cash Redemption Request?"
        }
        description={
          confirmDecision === "paid"
            ? `This will debit ${formatINR(selected?.amountPaise ?? 0)} from ${selected?.userName ?? "the plumber"}'s live loyalty wallet, record the payout, and send an instant notification to their mobile app.`
            : `This will decline ${selected?.userName ?? "the plumber"}'s ${formatINR(selected?.amountPaise ?? 0)} redemption request and notify them in the mobile app.`
        }
        confirmLabel={
          confirmDecision === "paid" ? "Confirm & Notify Plumber" : "Reject & Notify"
        }
        tone={confirmDecision === "paid" ? "success" : "danger"}
        loading={busy}
        onConfirm={() => {
          if (confirmDecision) void handleProcess(confirmDecision);
        }}
        onCancel={() => setConfirmDecision(null)}
      />

      {resultPopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[3px]"
            onClick={() => setResultPopup(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 text-center">
            <button
              type="button"
              onClick={() => setResultPopup(null)}
              aria-label="Close notification"
              className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
            <div
              className={`mx-auto h-12 w-12 rounded-2xl flex items-center justify-center ${
                resultPopup.tone === "success"
                  ? "bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/70"
                  : "bg-rose-50 text-rose-600 ring-8 ring-rose-50/70"
              }`}
            >
              {resultPopup.tone === "success" ? (
                <BellRing className="h-6 w-6" />
              ) : (
                <XCircle className="h-6 w-6" />
              )}
            </div>
            <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900">
              {resultPopup.title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              {resultPopup.message}
            </p>
            <button
              type="button"
              onClick={() => setResultPopup(null)}
              className="mt-6 w-full rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white py-2.5 text-xs font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
