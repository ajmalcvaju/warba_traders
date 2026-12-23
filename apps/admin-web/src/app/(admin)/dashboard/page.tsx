"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  UserCheck,
  FileCheck2,
  Banknote,
  Wallet,
  Package,
  IdCard,
  ArrowUpRight,
} from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import {
  subscribeLiveUsers,
  subscribeLiveProducts,
  subscribeLiveInvoices,
  subscribeLiveRedemptions,
  subscribeLiveWallets,
  subscribeLiveEmployees,
  type LiveUserRecord,
  type LiveProductRecord,
  type LiveInvoiceRecord,
  type LiveRedemptionRecord,
  type LiveWalletRecord,
  type LiveEmployeeRecord,
} from "@/lib/firestore-live";
import { formatINR } from "@/lib/utils";

export default function DashboardPage() {
  const [users, setUsers] = useState<LiveUserRecord[]>([]);
  const [products, setProducts] = useState<LiveProductRecord[]>([]);
  const [invoices, setInvoices] = useState<LiveInvoiceRecord[]>([]);
  const [redemptions, setRedemptions] = useState<LiveRedemptionRecord[]>([]);
  const [wallets, setWallets] = useState<LiveWalletRecord[]>([]);
  const [employees, setEmployees] = useState<LiveEmployeeRecord[]>([]);

  useEffect(() => {
    const unsubs = [
      subscribeLiveUsers(setUsers, false),
      subscribeLiveProducts(setProducts),
      subscribeLiveInvoices(setInvoices),
      subscribeLiveRedemptions(setRedemptions),
      subscribeLiveWallets(setWallets),
      subscribeLiveEmployees(setEmployees),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const pendingUsers = users.filter((u) => u.status === "pending");
  const pendingBills = invoices.filter((i) => i.status === "pending_review");
  const pendingRedemptions = redemptions.filter((r) => r.status === "pending");
  const totalWalletLiabilityPaise = wallets.reduce(
    (sum, w) => sum + Number(w.availablePaise || 0),
    0
  );
  const totalLifetimeCreditedPaise = wallets.reduce(
    (sum, w) => sum + Number(w.lifetimePaise || 0),
    0
  );

  const kpis = [
    {
      label: "Registered Plumbers",
      value: String(users.length),
      sub: `${pendingUsers.length} awaiting approval`,
      href: "/users",
      icon: Users,
      tone: "text-[#7B131E] bg-[#FDF2F3]",
    },
    {
      label: "Pending ESTIMATE Bills",
      value: String(pendingBills.length),
      sub: `${invoices.length} total bills submitted`,
      href: "/bills/verification",
      icon: FileCheck2,
      tone: "text-amber-700 bg-amber-50",
    },
    {
      label: "Active Wallet Liability",
      value: formatINR(totalWalletLiabilityPaise),
      sub: `${formatINR(totalLifetimeCreditedPaise)} lifetime credited`,
      href: "/loyalty/wallets",
      icon: Wallet,
      tone: "text-emerald-700 bg-emerald-50",
    },
    {
      label: "Pending Cash Payouts",
      value: String(pendingRedemptions.length),
      sub: `${redemptions.length} total redemption requests`,
      href: "/loyalty/redemptions",
      icon: Banknote,
      tone: "text-blue-700 bg-blue-50",
    },
    {
      label: "Published Products",
      value: String(products.filter((p) => p.published).length),
      sub: `${products.length} total SKUs in Firestore`,
      href: "/catalogue/products",
      icon: Package,
      tone: "text-indigo-700 bg-indigo-50",
    },
    {
      label: "Staff & Digital IDs",
      value: String(employees.length),
      sub: "Manage CR80 Privilege & Staff IDs",
      href: "/staff/id-cards",
      icon: IdCard,
      tone: "text-slate-700 bg-slate-100",
    },
  ];

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="WARBA TRADERS Operations Dashboard"
        description="Real-time metrics synced directly from your live warba-traders Firebase Firestore database."
        actions={
          <Link
            href="/bills/verification"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-4 py-2 text-xs font-semibold shadow-sm"
          >
            <FileCheck2 className="h-4 w-4" />
            Review Pending Bills ({pendingBills.length})
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Link key={k.label} href={k.href}>
              <Card className="p-5 hover:border-[#7B131E]/30 transition-all h-full">
                <div className="flex items-start justify-between">
                  <div className={`rounded-xl p-2.5 ${k.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-slate-400" />
                </div>
                <div className="mt-4 text-xs font-semibold text-slate-500">
                  {k.label}
                </div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                  {k.value}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">{k.sub}</div>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Pending Plumber Approvals
            </h2>
            <Link
              href="/users/pending"
              className="text-xs font-semibold text-[#7B131E] hover:underline"
            >
              Open Queue
            </Link>
          </div>
          {pendingUsers.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              All registered plumbers are reviewed. New sign-ups appear here automatically.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingUsers.slice(0, 5).map((u) => (
                <div key={u.uid} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{u.fullName}</div>
                    <div className="font-mono text-slate-500">{u.mobile}</div>
                  </div>
                  <Badge variant="warning">Pending</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Recent ESTIMATE Submissions
            </h2>
            <Link
              href="/bills/verification"
              className="text-xs font-semibold text-[#7B131E] hover:underline"
            >
              Verify Now
            </Link>
          </div>
          {invoices.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No ESTIMATE bills submitted yet. Bills uploaded from the mobile app appear here live.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {invoices.slice(0, 5).map((inv) => (
                <div key={inv.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900">
                      ESTIMATE #{inv.billNumber} · {inv.userName}
                    </div>
                    <div className="text-slate-500">{inv.billDate}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 tabular-nums">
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
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
