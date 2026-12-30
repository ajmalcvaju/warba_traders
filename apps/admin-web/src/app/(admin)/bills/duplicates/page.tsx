"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Eye,
  MapPin,
  Phone,
  ReceiptText,
  ShieldCheck,
  Trash2,
  User,
  X,
} from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { ImagePreviewModal } from "@/components/ui/image-preview-modal";
import { SuccessModal } from "@/components/ui/success-modal";
import {
  deleteInvoiceLockServerSide,
  subscribeLiveInvoiceLocks,
  subscribeLiveInvoices,
  subscribeLiveUsers,
  type LiveInvoiceLockRecord,
  type LiveInvoiceRecord,
  type LiveUserRecord,
} from "@/lib/firestore-live";
import { formatINR, getInitials } from "@/lib/utils";

export default function DuplicateAlertsPage() {
  const [locks, setLocks] = useState<LiveInvoiceLockRecord[]>([]);
  const [users, setUsers] = useState<LiveUserRecord[]>([]);
  const [invoices, setInvoices] = useState<LiveInvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLock, setSelectedLock] = useState<LiveInvoiceLockRecord | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<LiveInvoiceLockRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<{
    title: string;
    description: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState("Image Preview");

  useEffect(() => {
    const u1 = subscribeLiveInvoiceLocks((rows) => {
      setLocks(rows);
      setLoading(false);
    });
    const u2 = subscribeLiveUsers((rows) => setUsers(rows));
    const u3 = subscribeLiveInvoices((rows) => setInvoices(rows));
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  const userByUid = useMemo(() => {
    const map = new Map<string, LiveUserRecord>();
    for (const u of users) map.set(u.uid, u);
    return map;
  }, [users]);

  const invoiceById = useMemo(() => {
    const map = new Map<string, LiveInvoiceRecord>();
    for (const inv of invoices) map.set(inv.id, inv);
    return map;
  }, [invoices]);

  // Group raw Firestore lock keys (WARBA_EST_*, OCR_*, IMG_*) into 1 clean row per bill
  const groupedLocks = useMemo(() => {
    const byBill = new Map<string, LiveInvoiceLockRecord>();
    for (const l of locks) {
      const key =
        (l.billNumber && l.billNumber.trim().toUpperCase()) ||
        (l.invoiceId && l.invoiceId.trim()) ||
        l.id;
      const existing = byBill.get(key);
      if (!existing) {
        byBill.set(key, l);
      } else if (
        l.id.startsWith("WARBA_EST_") &&
        !existing.id.startsWith("WARBA_EST_")
      ) {
        // Prefer canonical WARBA_EST_* lock as the primary display key
        byBill.set(key, l);
      }
    }
    return Array.from(byBill.values()).sort((a, b) =>
      (b.billNumber || b.id).localeCompare(a.billNumber || a.id)
    );
  }, [locks]);

  const selectedUser = selectedLock ? userByUid.get(selectedLock.userId) : undefined;
  const selectedInvoice = selectedLock
    ? invoiceById.get(selectedLock.invoiceId) ??
      invoices.find(
        (inv) =>
          inv.billNumber === selectedLock.billNumber &&
          inv.userId === selectedLock.userId
      )
    : undefined;

  const selectedBillImages = useMemo(() => {
    if (!selectedInvoice) return [];
    const list: string[] = [];
    if (Array.isArray(selectedInvoice.pageImages)) {
      for (const img of selectedInvoice.pageImages) {
        if (img && !list.includes(img)) list.push(img);
      }
    }
    if (selectedInvoice.imageUrl && !list.includes(selectedInvoice.imageUrl)) {
      list.push(selectedInvoice.imageUrl);
    }
    return list;
  }, [selectedInvoice]);

  const formatAddress = (u?: LiveUserRecord) => {
    if (!u?.address) return "Not provided";
    const parts = [
      u.address.street,
      u.address.city,
      u.address.district,
      u.address.pincode,
    ].filter((s) => s && s.trim().length > 0);
    return parts.length > 0 ? parts.join(", ") : "Not provided";
  };

  const confirmDeleteLock = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    const res = await deleteInvoiceLockServerSide(deleteTarget.id, true);
    setDeleting(false);
    if (res.ok) {
      const removedSet = new Set(res.deletedIds ?? [deleteTarget.id]);
      setLocks((prev) => prev.filter((row) => !removedSet.has(row.id)));
      if (selectedLock && removedSet.has(selectedLock.id)) {
        setSelectedLock(null);
      }
      setSuccessMsg({
        title: "Duplicate Lock Deleted Successfully",
        description: `Removed ${res.deletedCount ?? 1} lock key(s) for Bill #${deleteTarget.billNumber} from Firestore /invoiceRegistry.`,
      });
    } else {
      setErrorMsg(res.error || "Failed to delete duplicate lock.");
    }
    setDeleteTarget(null);
  };

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Duplicate Invoice Protection Registry"
        description="One clean record per protected ESTIMATE bill (OCR & photo hash locks are enforced automatically in the background)."
        actions={<Badge variant="success">{groupedLocks.length} Protected Bills</Badge>}
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-800 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <Card className="p-10 text-center text-xs text-slate-500">
          Loading live invoice lock registry...
        </Card>
      ) : groupedLocks.length === 0 ? (
        <Card className="p-12 text-center">
          <ShieldCheck className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">
            Zero Duplicate Alerts — Registry Ready
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Every approved ESTIMATE bill is permanently locked here so it can never be rewarded twice.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Canonical Lock Key</th>
                  <th className="px-5 py-3 font-semibold">Bill No</th>
                  <th className="px-5 py-3 font-semibold">Uploaded By (Plumber)</th>
                  <th className="px-5 py-3 font-semibold">Reward Credited</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {groupedLocks.map((l) => {
                  const plumber = userByUid.get(l.userId);
                  const inv = invoiceById.get(l.invoiceId);
                  const displayName =
                    plumber?.fullName || inv?.userName || "Registered Plumber";
                  const displayMobile = plumber?.mobile || inv?.userMobile || "";
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-slate-700">
                        {l.id}
                      </td>
                      <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                        #{l.billNumber}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {displayName}
                        </div>
                        {displayMobile && (
                          <div className="text-[11px] font-mono text-slate-500">
                            {displayMobile}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-emerald-700 tabular-nums">
                        {formatINR(l.rewardPaise || 0)}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant="success">Locked Against Duplicates</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedLock(l)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 text-xs font-semibold text-indigo-700 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Plumber
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(l)}
                            title="Delete duplicate lock"
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 text-xs font-semibold text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Plumber & Locked Bill Details Modal */}
      {selectedLock && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setSelectedLock(null)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Uploaded Plumber &amp; Bill Lock Details
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Lock Key: {selectedLock.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLock(null)}
                aria-label="Close modal"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Plumber Card */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center gap-3.5">
                {selectedUser?.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedUser.photoUrl}
                    alt={selectedUser.fullName}
                    onClick={() => {
                      setPreviewTitle(`Plumber · ${selectedUser.fullName}`);
                      setPreviewSrc(selectedUser.photoUrl ?? null);
                    }}
                    className="h-14 w-14 rounded-2xl object-cover object-top border-2 border-[#7B131E] cursor-pointer shrink-0"
                  />
                ) : (
                  <div className="h-14 w-14 rounded-2xl bg-[#FDF2F3] border border-rose-200 text-[#7B131E] font-black text-base flex items-center justify-center shrink-0">
                    {getInitials(
                      selectedUser?.fullName ||
                        selectedInvoice?.userName ||
                        "WP"
                    )}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900">
                      {selectedUser?.fullName ||
                        selectedInvoice?.userName ||
                        "Registered Plumber"}
                    </span>
                    <Badge
                      variant={
                        selectedUser?.status === "approved"
                          ? "success"
                          : selectedUser?.status === "pending"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {selectedUser?.status || "verified"}
                    </Badge>
                  </div>
                  <div className="text-xs font-mono text-slate-500 mt-0.5">
                    ID: WT-PLB-{selectedLock.userId.slice(0, 6).toUpperCase()}
                  </div>
                  {(selectedUser?.mobile || selectedInvoice?.userMobile) && (
                    <div className="text-xs font-mono text-slate-700 flex items-center gap-1.5 mt-1">
                      <Phone className="h-3 w-3 text-[#7B131E]" />
                      <a
                        href={`tel:${selectedUser?.mobile || selectedInvoice?.userMobile}`}
                        className="hover:underline font-semibold"
                      >
                        {selectedUser?.mobile || selectedInvoice?.userMobile}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/80 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Address
                    </div>
                    <div className="text-slate-700 font-medium">
                      {formatAddress(selectedUser)}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <User className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Experience / Blood Group
                    </div>
                    <div className="text-slate-700 font-medium">
                      {selectedUser?.experience || "N/A"} ·{" "}
                      {selectedUser?.bloodGroup || "N/A"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Linked Bill Summary */}
            <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <ReceiptText className="h-4 w-4 text-[#7B131E]" />
                  Locked ESTIMATE #{selectedLock.billNumber}
                </div>
                <span className="text-xs font-extrabold text-emerald-700">
                  +{formatINR(selectedLock.rewardPaise || 0)} Reward
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <div className="text-[10px] text-slate-500">Bill Date</div>
                  <div className="font-bold text-slate-900">
                    {selectedInvoice?.billDate || "—"}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <div className="text-[10px] text-slate-500">SalesMan</div>
                  <div className="font-bold text-slate-900">
                    {selectedInvoice?.salesman || "—"}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <div className="text-[10px] text-slate-500">Bill Amount</div>
                  <div className="font-bold text-slate-900">
                    {selectedInvoice
                      ? formatINR(selectedInvoice.billAmountPaise || 0)
                      : "—"}
                  </div>
                </div>
              </div>

              {selectedBillImages.length > 0 && (
                <div className="pt-1">
                  <div className="text-[11px] font-semibold text-slate-600 mb-2">
                    Uploaded Bill Photo(s) ({selectedBillImages.length})
                  </div>
                  <div className="flex gap-2 overflow-x-auto">
                    {selectedBillImages.map((src, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setPreviewTitle(
                            `ESTIMATE #${selectedLock.billNumber} · Page ${idx + 1}`
                          );
                          setPreviewSrc(src);
                        }}
                        className="relative h-20 w-16 rounded-xl overflow-hidden border border-slate-200 hover:border-[#7B131E] shrink-0"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={`Bill page ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-0 inset-x-0 bg-slate-900/70 text-white text-[9px] font-bold py-0.5 text-center">
                          Page {idx + 1}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedLock(null)}
                className="rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-5 py-2 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ImagePreviewModal
        src={previewSrc}
        title={previewTitle}
        onClose={() => setPreviewSrc(null)}
      />

      <ConfirmModal
        open={deleteTarget !== null}
        tone="danger"
        title="Delete Duplicate Bill Lock?"
        description={
          deleteTarget
            ? `Remove Bill #${deleteTarget.billNumber} (${deleteTarget.id}) and all its related OCR / Image lock keys from /invoiceRegistry? This allows the bill to be uploaded again if needed.`
            : ""
        }
        confirmLabel="Delete Lock(s)"
        cancelLabel="Cancel"
        loading={deleting}
        onConfirm={() => void confirmDeleteLock()}
        onCancel={() => setDeleteTarget(null)}
      />

      <SuccessModal
        open={successMsg !== null}
        title={successMsg?.title ?? "Done Successfully"}
        description={successMsg?.description ?? ""}
        onClose={() => setSuccessMsg(null)}
      />
    </div>
  );
}
