"use client";

import React, { useState } from "react";
import { Download } from "lucide-react";
import { Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";

const REPORT_CARDS = [
  {
    id: "invoice_fraud",
    title: "Invoice Verification & Fraud Report",
    summary: "342 verified bills, 11 rejected, 3 duplicate hash alerts flagged.",
    format: "CSV",
    csvHeader: "BillNo,Status,EligibleINR,RewardINR,Remarks",
    csvRows: [
      "32198,Pending Manual Review,22900.00,229.00,ESTIMATE slip",
      "32292,Pending Manual Review,8800.00,88.00,Discounted ESTIMATE",
      "WT-26-8839,Duplicate Alert,8200.00,0.00,Duplicate hash blocked",
    ],
  },
  {
    id: "loyalty_ledger",
    title: "Loyalty Liability & Wallet Ledger",
    summary: "₹48,724.50 issued · ₹18,450.00 pending manual redemption.",
    format: "CSV",
    csvHeader: "Member,Role,LifetimeEarnedINR,RedeemedINR,AvailableINR",
    csvRows: [
      "Mohammed Nishad,Plumber,5828.50,3500.00,2328.50",
      "Faisal P.,Plumber,7920.00,4500.00,3420.00",
      "Shafeek Traders,Customer,4120.00,2000.00,2120.00",
    ],
  },
  {
    id: "whatsapp_enquiries",
    title: "WhatsApp Catalogue Enquiries",
    summary: "Top inquired SKUs across Plumbing, Paints, Sanitary & Lighting.",
    format: "CSV",
    csvHeader: "SKU,Product,Department,Enquiries",
    csvRows: [
      'WT-PLB-104,"Heavy Duty Brass Ball Valve (1"")",Plumbing,142',
      "WT-SAN-418,Single Lever Basin Mixer,Sanitary,119",
      "WT-PNT-209,Royale Luxury Emulsion (20L),Paints,96",
    ],
  },
  {
    id: "staff_id_audit",
    title: "Privilege & Staff QR ID Card Audit",
    summary: "Active Plumber Privilege Cards & Staff QR ID cards status report.",
    format: "CSV",
    csvHeader: "CardCode,Type,Holder,Status,ValidTill",
    csvRows: [
      "WT-PLB-10234,Plumber Privilege Card,Ajmal M. S,Active,31 Dec 2026",
      "WT-EMP-0024,Employee ID Card,Mohammed Ameen,Active,31 Dec 2028",
      "WT-EMP-0019,Employee ID Card,Former Staff Record,Revoked,10 Dec 2026",
    ],
  },
];

export default function ReportsPage() {
  const [downloaded, setDownloaded] = useState<string | null>(null);

  const exportCsv = (report: (typeof REPORT_CARDS)[number]) => {
    const csv = [report.csvHeader, ...report.csvRows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `warba_${report.id}_2026_12.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded(report.title);
  };

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Business & Financial Reports"
        description="Export verified invoice summaries, loyalty liability ledgers, manual payout reconciliations, and WhatsApp enquiry trends."
        actions={
          <span className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
            Period: 01 Dec – 16 Dec 2026
          </span>
        }
      />

      {downloaded && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          Downloaded CSV report: {downloaded}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {REPORT_CARDS.map((r) => (
          <Card key={r.id} className="p-5 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{r.title}</h2>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                {r.summary}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400">
                {r.format}
              </span>
              <button
                type="button"
                onClick={() => exportCsv(r)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 text-[#7B131E] hover:bg-[#FDF2F3] px-3.5 py-1.5 text-xs font-semibold transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
