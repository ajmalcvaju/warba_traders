"use client";

import React, { useState } from "react";
import { CloudUpload, Download, CheckCircle2, ReceiptText } from "lucide-react";
import { Badge, Card, DevModeBanner } from "@/components/ui/primitives";
import { formatINR } from "@/lib/utils";

interface BillingRecordRow {
  billNo: string;
  date: string;
  mobile: string;
  amountPaise: number;
  status:
    | "Matched · In Review"
    | "Awaiting App Upload"
    | "Duplicate Attempted"
    | "Verified & Credited";
}

export default function OriginalBillingRecordsPage() {
  const [records, setRecords] = useState<BillingRecordRow[]>([]);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const downloadCsvTemplate = () => {
    const csv = [
      "BillNo,BillDate(DD/MM/YYYY),CustomerMobile,EligibleAmountINR,SalesMan",
      "32198,14/12/2026,+919847011223,22900.00,AMEEN",
      "32292,14/12/2026,+919847077812,8800.00,RAFI",
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "warba_pos_billing_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      let imported = 0;
      let duplicates = 0;
      const existingNos = new Set(records.map((r) => r.billNo.toUpperCase()));
      const nextRows: BillingRecordRow[] = [];

      for (const line of lines.slice(1)) {
        const [billNo, date, mobile, amt] = line.split(",").map((s) => s.trim());
        if (!billNo || !amt) continue;
        if (existingNos.has(billNo.toUpperCase())) {
          duplicates++;
          continue;
        }
        const paise = Math.round((Number.parseFloat(amt) || 0) * 100);
        if (paise <= 0) continue;
        existingNos.add(billNo.toUpperCase());
        nextRows.push({
          billNo,
          date: date || "16/12/2026",
          mobile: mobile || "Counter Cash",
          amountPaise: paise,
          status: "Awaiting App Upload",
        });
        imported++;
      }

      if (nextRows.length > 0) {
        setRecords((prev) => [...nextRows, ...prev]);
      }
      setImportNotice(
        `Processed ${file.name}: ${imported} billing record(s) imported, ${duplicates} duplicate(s) skipped.`
      );
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div>
      <DevModeBanner />

      {importNotice && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            {importNotice}
          </span>
          <button type="button" onClick={() => setImportNotice(null)} className="hover:underline">
            Dismiss
          </button>
        </div>
      )}

      <Card className="p-5 mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-[#FDF2F3] text-[#7B131E] flex items-center justify-center shrink-0">
            <CloudUpload className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900">
              POS / Tally Billing Record Sync (CSV &amp; Excel)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload daily store ESTIMATE/GST invoices so OCR verification can auto-match customer bill submissions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={downloadCsvTemplate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download Template
          </button>
          <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-4 py-2 text-xs font-semibold shadow-sm cursor-pointer">
            <CloudUpload className="h-3.5 w-3.5" />
            Upload Billing CSV
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvUpload}
              className="hidden"
            />
          </label>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Synced Store Invoices ({records.length} Records Loaded)
          </h2>
          <span className="text-xs text-slate-400">CSV duplicate guard enabled</span>
        </div>

        {records.length === 0 ? (
          <div className="p-12 text-center">
            <ReceiptText className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">
              No store invoices synced yet
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Click &ldquo;Upload Billing CSV&rdquo; above to import your POS / Tally billing records.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3 font-semibold">Bill No</th>
                  <th className="px-5 py-3 font-semibold">Bill Date</th>
                  <th className="px-5 py-3 font-semibold">Customer Mobile</th>
                  <th className="px-5 py-3 font-semibold">Eligible Amount</th>
                  <th className="px-5 py-3 font-semibold text-right">Verification Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec.billNo} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                      {rec.billNo}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{rec.date}</td>
                    <td className="px-5 py-3.5 font-mono text-slate-600">{rec.mobile}</td>
                    <td className="px-5 py-3.5 font-bold text-slate-900 tabular-nums">
                      {formatINR(rec.amountPaise)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Badge
                        variant={
                          rec.status === "Verified & Credited"
                            ? "success"
                            : rec.status === "Duplicate Attempted"
                              ? "danger"
                              : rec.status === "Matched · In Review"
                                ? "warning"
                                : "neutral"
                        }
                      >
                        {rec.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
