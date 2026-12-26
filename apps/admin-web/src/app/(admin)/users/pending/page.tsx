"use client";

import React, { useEffect, useState } from "react";
import { Briefcase, CheckCircle2, PhoneCall, Users, XCircle } from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import {
  subscribeLiveUsers,
  updateUserStatusLive,
  type LiveUserRecord,
} from "@/lib/firestore-live";
import { cn, getInitials } from "@/lib/utils";

export default function PendingApprovalsPage() {
  const [applicants, setApplicants] = useState<LiveUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string>("");
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const unsub = subscribeLiveUsers((rows) => {
      setApplicants(rows);
      setLoading(false);
      setSelectedId((prev) =>
        rows.some((r) => r.uid === prev) ? prev : (rows[0]?.uid ?? "")
      );
    }, true);
    return () => unsub();
  }, []);

  const selected = applicants.find((a) => a.uid === selectedId) ?? applicants[0] ?? null;

  const handleDecision = async (
    decision: "approved" | "rejected",
    approvedRole?: "plumber" | "marketing_staff"
  ) => {
    if (!selected) return;
    setBusy(true);
    const res = await updateUserStatusLive(selected.uid, decision, approvedRole);
    setBusy(false);
    if (res.ok) {
      const roleLabel =
        approvedRole === "marketing_staff"
          ? "EMPLOYEE"
          : "REGISTERED PLUMBER";
      setToast(
        decision === "approved"
          ? `${selected.fullName} (${selected.mobile}) approved as ${roleLabel} in live Firestore.`
          : `${selected.fullName} (${selected.mobile}) has been REJECTED in live Firestore.`
      );
    } else {
      setToast(`Error: ${res.error ?? "Sign in as Super Admin to approve users."}`);
    }
  };

  return (
    <div>
      <DevModeBanner />

      <PageHeader
        title="Pending Plumber Approvals"
        description="Live registration queue from the WARBA TRADERS mobile app. Approve plumbers to enable bill uploads and loyalty wallets."
        actions={
          <Badge variant="warning">
            {applicants.length} Pending in Firestore
          </Badge>
        }
      />

      {toast && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          Loading live pending registrations from Firestore...
        </Card>
      ) : applicants.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            No Pending Plumber Registrations
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            New plumbers who sign up on the WARBA TRADERS mobile app will appear here automatically in real time.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                Awaiting Verification ({applicants.length})
              </span>
              <span className="text-xs text-emerald-700 font-semibold">Live Stream</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Plumber</th>
                    <th className="px-5 py-3 font-semibold">Location</th>
                    <th className="px-5 py-3 font-semibold">Experience</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applicants.map((a) => {
                    const active = selected?.uid === a.uid;
                    const loc = [a.address?.city, a.address?.district]
                      .filter(Boolean)
                      .join(", ");
                    return (
                      <tr
                        key={a.uid}
                        onClick={() => setSelectedId(a.uid)}
                        className={cn(
                          "cursor-pointer transition-colors",
                          active ? "bg-[#FDF2F3]/70" : "hover:bg-slate-50"
                        )}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-[#7B131E] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                              {getInitials(a.fullName || "P")}
                            </div>
                            <div>
                              <div className="font-semibold text-slate-900">
                                {a.fullName}
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono">
                                {a.mobile}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">{loc || "—"}</td>
                        <td className="px-5 py-3.5 text-slate-600">
                          {a.experience || "Not specified"}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant="warning">Pending</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {selected && (
            <Card className="lg:col-span-5 p-6 h-fit">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-2xl bg-[#7B131E] text-white font-bold flex items-center justify-center">
                    {getInitials(selected.fullName || "P")}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {selected.fullName}
                    </h3>
                    <div className="text-xs font-mono text-slate-500">
                      {selected.mobile}
                    </div>
                  </div>
                </div>
                <Badge variant="brand">Plumber</Badge>
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Street / House</span>
                  <span className="font-semibold text-slate-800">
                    {selected.address?.street || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">City &amp; District</span>
                  <span className="font-semibold text-slate-800">
                    {[selected.address?.city, selected.address?.district]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">PIN Code</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {selected.address?.pincode || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Experience</span>
                  <span className="font-semibold text-slate-800">
                    {selected.experience || "Not provided"}
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDecision("approved", "plumber")}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve as Plumber
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDecision("approved", "marketing_staff")}
                    className="rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Briefcase className="h-4 w-4" />
                    Approve as Employee
                  </button>
                </div>
                <div className="flex items-center gap-2.5">
                  <a
                    href={`tel:${selected.mobile}`}
                    className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    Call
                  </a>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDecision("rejected")}
                    className="flex-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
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
