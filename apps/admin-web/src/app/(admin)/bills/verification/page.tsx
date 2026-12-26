"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ReceiptText,
  Eye,
} from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { ImagePreviewModal } from "@/components/ui/image-preview-modal";
import {
  invalidateLiveCache,
  subscribeLiveInvoices,
  subscribeLiveUsers,
  verifyInvoiceServerSide,
  type LiveInvoiceRecord,
  type LiveUserRecord,
} from "@/lib/firestore-live";
import { formatINR } from "@/lib/utils";

export default function InvoiceVerificationPage() {
  const [invoices, setInvoices] = useState<LiveInvoiceRecord[]>([]);
  const [users, setUsers] = useState<LiveUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending_review" | "approved" | "rejected"
  >("all");
  const [selectedId, setSelectedId] = useState("");
  const [billNo, setBillNo] = useState("");
  const [billDate, setBillDate] = useState("");
  const [salesman, setSalesman] = useState("");
  const [billAmountRupees, setBillAmountRupees] = useState("0.00");
  const [rewardRatePercent, setRewardRatePercent] = useState<number>(1);
  const [customRewardRupees, setCustomRewardRupees] = useState<string>("");
  const [manualVerified, setManualVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"approve" | "reject" | null>(null);
  const [resultPopup, setResultPopup] = useState<{
    tone: "success" | "danger";
    title: string;
    message: string;
  } | null>(null);
  const [previewImg, setPreviewImg] = useState<{ src: string; title: string } | null>(null);

  useEffect(() => {
    const unsub = subscribeLiveInvoices((rows) => {
      setInvoices(rows);
      setLoading(false);
      const pending = rows.filter((r) => r.status === "pending_review");
      const first = pending[0] ?? rows[0];
      if (first) {
        setSelectedId((prev) => (rows.some((r) => r.id === prev) ? prev : first.id));
      }
    });
    const unsubUsers = subscribeLiveUsers((rows) => setUsers(rows));
    return () => {
      unsub();
      unsubUsers();
    };
  }, []);

  const pendingCount = invoices.filter((i) => i.status === "pending_review").length;
  const approvedCount = invoices.filter((i) => i.status === "approved").length;
  const rejectedCount = invoices.filter((i) => i.status === "rejected").length;

  const filteredInvoices = invoices.filter((i) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "pending_review") {
      return i.status !== "approved" && i.status !== "rejected";
    }
    return i.status === statusFilter;
  });

  const selected =
    filteredInvoices.find((i) => i.id === selectedId) ??
    filteredInvoices[0] ??
    null;

  const selectedUser = selected
    ? users.find((u) => u.uid === selected.userId)
    : undefined;
  const isSalesStaff = selectedUser?.role === "marketing_staff";

  useEffect(() => {
    if (!selected) return;
    setBillNo(selected.billNumber || "");
    setBillDate(selected.billDate || "");
    setSalesman(selected.salesman || "");
    setBillAmountRupees(((selected.billAmountPaise || 0) / 100).toFixed(2));
    const defaultRate = isSalesStaff ? 0.25 : 1;
    setRewardRatePercent(defaultRate);
    setCustomRewardRupees("");
    setManualVerified(false);
  }, [selected?.id, isSalesStaff]);

  const parsedRupees = Number(billAmountRupees.replace(/,/g, "")) || 0;
  const eligiblePaise = Math.max(0, Math.round(parsedRupees * 100));
  const autoRewardPaise = Math.floor(
    (eligiblePaise * Math.round(rewardRatePercent * 100)) / 10000
  );
  const hasCustomReward = customRewardRupees.trim() !== "";
  const parsedCustomRewardPaise = Math.max(
    0,
    Math.round((Number(customRewardRupees.replace(/,/g, "")) || 0) * 100)
  );
  const rewardPaise = hasCustomReward
    ? parsedCustomRewardPaise
    : autoRewardPaise;

  const handleDecision = async (decision: "approve" | "reject") => {
    if (!selected) return;
    setBusy(true);
    const res = await verifyInvoiceServerSide({
      invoiceId: selected.id,
      decision,
      billNumber: billNo.trim(),
      billDate: billDate.trim(),
      billAmountPaise: eligiblePaise,
      rewardPaise,
      rewardRatePercent: hasCustomReward ? undefined : rewardRatePercent,
    });
    setBusy(false);
    setConfirmAction(null);
    if (res.ok) {
      invalidateLiveCache("invoices", "wallets", "invoiceLocks");
      setManualVerified(false);
      setResultPopup(
        decision === "approve"
          ? {
              tone: "success",
              title: "Bill Approved & Reward Credited!",
              message: `ESTIMATE #${billNo} has been verified and ${formatINR(res.rewardPaise ?? rewardPaise)} (${hasCustomReward ? "admin-decided" : `${rewardRatePercent}%`} reward) was credited atomically to ${selected.userName}'s loyalty wallet.`,
            }
          : {
              tone: "danger",
              title: "Bill Rejected",
              message: `ESTIMATE #${billNo} has been rejected. ${selected.userName} has been notified automatically in the mobile app.`,
            }
      );
    } else {
      setResultPopup({
        tone: "danger",
        title: "Verification Failed",
        message: res.error ?? "Could not process this invoice. Please try again.",
      });
    }
  };

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Live ESTIMATE Invoice Verification"
        description="Cross-check uploaded plumber ESTIMATE slips against paid POS records before crediting 1% loyalty rewards."
        actions={<Badge variant="brand">{pendingCount} Pending Review</Badge>}
      />

      {/* Mandatory ESTIMATE Governance Notice */}
      <div className="mb-5 rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950">
          <strong>Original billing record unavailable — manual verification required.</strong>{" "}
          WARBA TRADERS <code>ESTIMATE</code> slips do not print a merchant header or GSTIN and may include unpaid quotations. Confirm the paid POS bill before approving 1% on post-discount <strong>Bill Amount</strong>.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Queue */}
        <Card className="lg:col-span-5 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                Submitted ESTIMATE Bills ({filteredInvoices.length})
              </span>
              <Badge variant="success">Live Firestore</Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["all", `All (${invoices.length})`],
                  ["pending_review", `Pending (${pendingCount})`],
                  ["approved", `Approved (${approvedCount})`],
                  ["rejected", `Rejected (${rejectedCount})`],
                ] as const
              ).map(([val, label]) => {
                const active = statusFilter === val;
                const activeTone =
                  val === "approved"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : val === "pending_review"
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
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Loading live bills...
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="p-10 text-center">
              <ReceiptText className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                {invoices.length === 0
                  ? "No bills submitted yet"
                  : `No ${
                      statusFilter === "pending_review"
                        ? "pending"
                        : statusFilter
                    } bills found`}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {invoices.length === 0
                  ? "ESTIMATE slips uploaded by plumbers on the mobile app will appear here in real time."
                  : "Switch to another filter tab above to view other submitted bills."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredInvoices.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => setSelectedId(inv.id)}
                  className={`w-full text-left px-5 py-3.5 transition-colors flex items-center justify-between ${
                    selected?.id === inv.id ? "bg-[#FDF2F3]/80" : "hover:bg-slate-50"
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      ESTIMATE #{inv.billNumber || "—"}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {inv.userName} · {inv.billDate || "No date"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-extrabold text-slate-900 tabular-nums">
                      {formatINR(inv.billAmountPaise || 0)}
                    </div>
                    <Badge
                      variant={
                        inv.status === "approved"
                          ? "success"
                          : inv.status === "rejected"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {inv.status}
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Right Verification & Atomic Credit Panel */}
        <Card className="lg:col-span-7 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              {selected
                ? `Verify ESTIMATE #${selected.billNumber} · ${selected.userName}`
                : "ESTIMATE Verification Controls"}
            </h2>
            {selected && (
              <Badge variant={isSalesStaff ? "info" : "brand"}>
                {isSalesStaff
                  ? "Employee (Default 0.25%)"
                  : "Registered Plumber (Default 1%)"}
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {selected
              ? `Mobile: ${selected.userMobile || "—"} · Status: ${selected.status} · ${selected.pageImages?.length ?? 0} page(s) attached`
              : "Select an uploaded ESTIMATE bill from the left queue to inspect and credit 1%."}
          </p>

          {/* Attached Multi-Page Bill Photos */}
          {selected?.pageImages && selected.pageImages.length > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-bold text-slate-700">
                  Uploaded Bill Pages ({selected.pageImages.length})
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewImg({
                      src: selected.pageImages![0],
                      title: `ESTIMATE #${selected.billNumber || "Bill"} · Page 1 of ${selected.pageImages!.length}`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 text-[11px] font-semibold text-indigo-700"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview Bill
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {selected.pageImages.map((imgSrc, pIdx) => (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() =>
                      setPreviewImg({
                        src: imgSrc,
                        title: `ESTIMATE #${selected.billNumber || "Bill"} · Page ${pIdx + 1} of ${selected.pageImages!.length}`,
                      })
                    }
                    className="group relative rounded-xl border border-slate-200 overflow-hidden bg-slate-50 aspect-[3/4] block text-left"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgSrc}
                      alt={`Bill Page ${pIdx + 1}`}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/70 text-white px-2 py-0.5 text-[10px] font-bold">
                      Page {pIdx + 1}
                    </span>
                    <span className="absolute top-1.5 right-1.5 rounded-md bg-white/90 text-slate-800 px-1.5 py-0.5 text-[10px] font-bold inline-flex items-center gap-1 shadow-sm opacity-90 group-hover:opacity-100">
                      <Eye className="h-3 w-3 text-[#7B131E]" />
                      Zoom
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <ImagePreviewModal
            src={previewImg?.src ?? null}
            title={previewImg?.title ?? "Purchase Bill Preview"}
            onClose={() => setPreviewImg(null)}
          />

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bill No (5-Digit ESTIMATE)
              </label>
              <input
                value={billNo}
                onChange={(e) => setBillNo(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono outline-none focus:border-[#7B131E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bill Date
              </label>
              <input
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#7B131E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                SalesMan
              </label>
              <input
                value={salesman}
                onChange={(e) => setSalesman(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#7B131E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Eligible Post-Discount Bill Amount (₹)
              </label>
              <input
                value={billAmountRupees}
                onChange={(e) => setBillAmountRupees(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-bold tabular-nums outline-none focus:border-[#7B131E]"
              />
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-[#FEF8EC] border border-amber-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-amber-950">
                  Admin-Decided Loyalty Reward (Post-Discount)
                </div>
                <div className="text-[11px] text-amber-800 mt-0.5">
                  Pick a rate preset (0.25% employee · 0.5% special · 1% plumber) or enter an exact ₹ amount for mixed 1% + 0.5% bills.
                </div>
              </div>
              <div className="text-xl font-extrabold text-[#7B131E] tabular-nums">
                +{formatINR(rewardPaise)}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[0.25, 0.5, 1, 1.5, 2].map((rate) => {
                const active = !hasCustomReward && rewardRatePercent === rate;
                return (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => {
                      setRewardRatePercent(rate);
                      setCustomRewardRupees("");
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold border transition-colors ${
                      active
                        ? "bg-[#7B131E] text-white border-[#7B131E]"
                        : "bg-white text-amber-950 border-amber-300 hover:bg-amber-100/70"
                    }`}
                  >
                    {rate}%
                    {rate === 0.25
                      ? " (Employee)"
                      : rate === 0.5
                        ? " (Special)"
                        : rate === 1
                          ? " (Plumber)"
                          : ""}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <label className="text-[11px] font-bold text-amber-950 shrink-0">
                Or Custom Final Reward (₹):
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={customRewardRupees}
                onChange={(e) => setCustomRewardRupees(e.target.value)}
                placeholder={`Auto (${(autoRewardPaise / 100).toFixed(2)})`}
                className="w-40 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold tabular-nums text-slate-900 outline-none focus:border-[#7B131E]"
              />
              {hasCustomReward && (
                <button
                  type="button"
                  onClick={() => setCustomRewardRupees("")}
                  className="text-[11px] font-semibold text-[#7B131E] hover:underline"
                >
                  Use {rewardRatePercent}% auto
                </button>
              )}
            </div>
          </div>

          <label className="mt-5 flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={manualVerified}
              onChange={(e) => setManualVerified(e.target.checked)}
              className="mt-0.5 accent-[#7B131E]"
            />
            <span>
              I confirm this <strong>ESTIMATE</strong> matches a paid WARBA TRADERS purchase in our POS register and is not an unpaid quotation or duplicate.
            </span>
          </label>

          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              disabled={!selected || busy || selected.status !== "pending_review"}
              onClick={() => setConfirmAction("reject")}
              className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <XCircle className="h-4 w-4" />
              Reject Bill
            </button>
            <button
              type="button"
              disabled={
                !selected ||
                !manualVerified ||
                busy ||
                selected.status !== "pending_review"
              }
              onClick={() => setConfirmAction("approve")}
              className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              {busy ? "Crediting..." : `Approve & Credit ${formatINR(rewardPaise)}`}
            </button>
          </div>
        </Card>
      </div>

      <ConfirmModal
        open={confirmAction !== null}
        tone={confirmAction === "reject" ? "danger" : "brand"}
        title={
          confirmAction === "approve"
            ? `Approve ESTIMATE #${billNo}?`
            : `Reject ESTIMATE #${billNo}?`
        }
        description={
          confirmAction === "approve"
            ? `Confirm approving ESTIMATE #${billNo} (${formatINR(eligiblePaise)}) for ${selected?.userName ?? "Plumber"} and crediting +${formatINR(rewardPaise)} (1% reward) atomically to their wallet?`
            : `Are you sure you want to reject ESTIMATE #${billNo} submitted by ${selected?.userName ?? "Plumber"}? They will receive an instant notification in the app.`
        }
        confirmLabel={
          confirmAction === "approve"
            ? `Approve & Credit ${formatINR(rewardPaise)}`
            : "Reject Bill"
        }
        cancelLabel="Cancel"
        loading={busy}
        onConfirm={() => {
          if (confirmAction) void handleDecision(confirmAction);
        }}
        onCancel={() => {
          if (!busy) setConfirmAction(null);
        }}
      />

      {resultPopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[2px]"
          onClick={() => setResultPopup(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`mx-auto h-14 w-14 rounded-full flex items-center justify-center ${
                resultPopup.tone === "success"
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-rose-50 text-rose-600"
              }`}
            >
              {resultPopup.tone === "success" ? (
                <CheckCircle2 className="h-8 w-8" />
              ) : (
                <XCircle className="h-8 w-8" />
              )}
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              {resultPopup.title}
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              {resultPopup.message}
            </p>
            <button
              type="button"
              onClick={() => setResultPopup(null)}
              className={`mt-5 w-full rounded-xl py-2.5 text-xs font-semibold text-white shadow-sm ${
                resultPopup.tone === "success"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-[#7B131E] hover:bg-[#961926]"
              }`}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
