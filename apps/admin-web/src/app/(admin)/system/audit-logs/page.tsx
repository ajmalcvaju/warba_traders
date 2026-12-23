"use client";

import React, { useEffect, useState } from "react";
import { Download, History } from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import {
  subscribeLiveAuditLogs,
  type LiveAuditLogRecord,
} from "@/lib/firestore-live";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<LiveAuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeLiveAuditLogs((rows) => {
      setLogs(rows);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const exportCsv = () => {
    const header = "ID,Event,ActorUID,TargetReference\n";
    const body = logs
      .map((l) => `"${l.id}","${l.event}","${l.actorUid}","${l.targetReference}"`)
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "warba_live_audit_logs.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Live Security & Audit Logs"
        description="Immutable server-written audit trail from Firestore /auditLogs."
        actions={
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Export Live CSV
          </button>
        }
      />

      {loading ? (
        <Card className="p-10 text-center text-xs text-slate-500">
          Loading live audit trail...
        </Card>
      ) : logs.length === 0 ? (
        <Card className="p-12 text-center">
          <History className="h-8 w-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">No audit events recorded yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Bill approvals, rejections, cash payouts, and card actions are logged here automatically.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Event</th>
                  <th className="px-5 py-3 font-semibold">Target Reference</th>
                  <th className="px-5 py-3 font-semibold">Actor UID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <Badge variant="brand">{l.event}</Badge>
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                      {l.targetReference}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-500">
                      {l.actorUid}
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
