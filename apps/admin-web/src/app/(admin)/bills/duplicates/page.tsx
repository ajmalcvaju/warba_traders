"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import {
  subscribeLiveInvoiceLocks,
  type LiveInvoiceLockRecord,
} from "@/lib/firestore-live";
import { formatINR } from "@/lib/utils";

export default function DuplicateAlertsPage() {
  const [locks, setLocks] = useState<LiveInvoiceLockRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeLiveInvoiceLocks((rows) => {
      setLocks(rows);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Duplicate Invoice Protection Registry"
        description="Live canonical Bill No locks in Firestore /invoiceRegistry — any repeated submission of these bills is automatically blocked."
        actions={<Badge variant="success">{locks.length} Protected Bill Locks</Badge>}
      />

      {loading ? (
        <Card className="p-10 text-center text-xs text-slate-500">
          Loading live invoice lock registry...
        </Card>
      ) : locks.length === 0 ? (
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
                  <th className="px-5 py-3 font-semibold">Reward Credited</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {locks.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-slate-700">{l.id}</td>
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                      #{l.billNumber}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-emerald-700 tabular-nums">
                      {formatINR(l.rewardPaise || 0)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant="success">Locked Against Duplicates</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
