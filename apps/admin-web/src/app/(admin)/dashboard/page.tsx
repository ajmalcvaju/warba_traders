"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Users,
  FileCheck2,
  Banknote,
  Wallet,
  Package,
  IdCard,
  ClipboardList,
  ArrowUpRight,
  Plus,
} from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import {
  fetchEmployeeActivitiesServerSide,
  subscribeLiveUsers,
  subscribeLiveProducts,
  subscribeLiveInvoices,
  subscribeLiveRedemptions,
  subscribeLiveWallets,
  subscribeLiveEmployees,
  type LiveEmployeeActivityRecord,
  type LiveUserRecord,
  type LiveProductRecord,
  type LiveInvoiceRecord,
  type LiveRedemptionRecord,
  type LiveWalletRecord,
  type LiveEmployeeRecord,
} from "@/lib/firestore-live";
import { formatINR } from "@/lib/utils";

function formatInvoiceStatus(status: string): {
  label: string;
  variant: "success" | "danger" | "warning";
} {
  if (status === "approved") return { label: "Approved", variant: "success" };
  if (status === "rejected") return { label: "Rejected", variant: "danger" };
  return { label: "Pending Review", variant: "warning" };
}

export default function DashboardPage() {
  const [users, setUsers] = useState<LiveUserRecord[]>([]);
  const [products, setProducts] = useState<LiveProductRecord[]>([]);
  const [invoices, setInvoices] = useState<LiveInvoiceRecord[]>([]);
  const [redemptions, setRedemptions] = useState<LiveRedemptionRecord[]>([]);
  const [wallets, setWallets] = useState<LiveWalletRecord[]>([]);
  const [employees, setEmployees] = useState<LiveEmployeeRecord[]>([]);
  const [activities, setActivities] = useState<LiveEmployeeActivityRecord[]>([]);

  useEffect(() => {
    const unsubs = [
      subscribeLiveUsers(setUsers, false),
      subscribeLiveProducts(setProducts),
      subscribeLiveInvoices(setInvoices),
      subscribeLiveRedemptions(setRedemptions),
      subscribeLiveWallets(setWallets),
      subscribeLiveEmployees(setEmployees),
    ];
    void fetchEmployeeActivitiesServerSide().then((res) => {
      if (res.ok) setActivities(res.activities);
    });
    return () => unsubs.forEach((u) => u());
  }, []);

  // Separate real Plumbers vs App-registered Employees (excluding admin accounts)
  const nonAdminUsers = useMemo(
    () =>
      users.filter((u) => {
        const r = (u.role || "").toLowerCase();
        return r !== "admin" && r !== "super_admin";
      }),
    [users]
  );

  const plumberUsers = useMemo(
    () => nonAdminUsers.filter((u) => u.role !== "marketing_staff"),
    [nonAdminUsers]
  );
  const approvedPlumbers = useMemo(
    () => plumberUsers.filter((u) => u.status === "approved"),
    [plumberUsers]
  );
  const appEmployees = useMemo(
    () =>
      nonAdminUsers.filter(
        (u) => u.role === "marketing_staff" && u.status === "approved"
      ),
    [nonAdminUsers]
  );

  // Deduplicate combined Employees (App-linked Employees + /employees directory)
  const totalEmployeesCount = useMemo(() => {
    const seenPhones = new Set<string>();
    let count = 0;
    for (const e of appEmployees) {
      const p = (e.mobile || "").replace(/\D/g, "").slice(-10);
      if (p) seenPhones.add(p);
      count += 1;
    }
    for (const d of employees) {
      const p = (d.phone || "").replace(/\D/g, "").slice(-10);
      if (p && seenPhones.has(p)) continue;
      count += 1;
    }
    return count;
  }, [appEmployees, employees]);

  const pendingUsers = useMemo(
    () => nonAdminUsers.filter((u) => u.status === "pending"),
    [nonAdminUsers]
  );

  const sortedInvoices = useMemo(() => {
    return [...invoices].sort((a, b) => {
      const aSec =
        (a as unknown as { createdAt?: { seconds?: number } }).createdAt?.seconds ?? 0;
      const bSec =
        (b as unknown as { createdAt?: { seconds?: number } }).createdAt?.seconds ?? 0;
      return bSec - aSec;
    });
  }, [invoices]);

  const pendingBills = useMemo(
    () => sortedInvoices.filter((i) => i.status === "pending_review"),
    [sortedInvoices]
  );
  const pendingRedemptions = useMemo(
    () => redemptions.filter((r) => r.status === "pending"),
    [redemptions]
  );

  // Compute wallet liability strictly across existing user accounts (ignore orphaned docs)
  const activeUserIds = useMemo(
    () => new Set(nonAdminUsers.map((u) => u.uid)),
    [nonAdminUsers]
  );
  const activeWallets = useMemo(
    () =>
      activeUserIds.size > 0
        ? wallets.filter((w) => activeUserIds.has(w.userId))
        : wallets,
    [wallets, activeUserIds]
  );

  const totalWalletLiabilityPaise = activeWallets.reduce(
    (sum, w) => sum + Number(w.availablePaise || 0),
    0
  );
  const totalLifetimeCreditedPaise = activeWallets.reduce(
    (sum, w) => sum + Number(w.lifetimePaise || 0),
    0
  );

  const publishedProducts = products.filter((p) => p.published);
  const outOfStockCount = publishedProducts.filter((p) => p.inStock === false).length;
  const totalActivityRewardsPaise = activities.reduce(
    (sum, a) => sum + Number(a.rewardPaise || 0),
    0
  );

  const kpis = [
    {
      label: "Registered Plumbers",
      value: String(plumberUsers.length),
      sub: `${approvedPlumbers.length} approved · ${pendingUsers.length} pending`,
      href: "/users",
      icon: Users,
      tone: "text-[#7B131E] bg-[#FDF2F3]",
    },
    {
      label: "WARBA Employees",
      value: String(totalEmployeesCount),
      sub: `${appEmployees.length} app linked · ${activities.length} activities logged`,
      href: "/staff/activities",
      icon: IdCard,
      tone: "text-slate-700 bg-slate-100",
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
      value: String(publishedProducts.length),
      sub:
        outOfStockCount > 0
          ? `${publishedProducts.length - outOfStockCount} in stock · ${outOfStockCount} out of stock`
          : `${products.length} total products in catalogue`,
      href: "/catalogue/products",
      icon: Package,
      tone: "text-indigo-700 bg-indigo-50",
    },
  ];

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="WARBA TRADERS Operations Dashboard"
        description="Real-time metrics synced directly from your live warba-traders Firebase Firestore database."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href="/staff/activities"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-semibold shadow-xs"
            >
              <Plus className="h-3.5 w-3.5 text-[#7B131E]" />
              Log Employee Activity
            </Link>
            <Link
              href="/bills/verification"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-4 py-2 text-xs font-semibold shadow-sm"
            >
              <FileCheck2 className="h-4 w-4" />
              Review Pending Bills ({pendingBills.length})
            </Link>
          </div>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Pending User Approvals */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Pending User Approvals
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
              All registrations are reviewed. New sign-ups appear here automatically.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingUsers.slice(0, 5).map((u) => (
                <div
                  key={u.uid}
                  className="py-2.5 flex items-center justify-between text-xs"
                >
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

        {/* Recent ESTIMATE Submissions */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Recent ESTIMATE Bills
            </h2>
            <Link
              href="/bills/verification"
              className="text-xs font-semibold text-[#7B131E] hover:underline"
            >
              Verify Now
            </Link>
          </div>
          {sortedInvoices.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No ESTIMATE bills submitted yet. Bills uploaded from the mobile app appear here live.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {sortedInvoices.slice(0, 5).map((inv) => {
                const st = formatInvoiceStatus(inv.status);
                return (
                  <div
                    key={inv.id}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">
                        ESTIMATE #{inv.billNumber} · {inv.userName}
                      </div>
                      <div className="text-slate-500">{inv.billDate || "No date"}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-bold text-slate-900 tabular-nums">
                        {formatINR(inv.billAmountPaise || 0)}
                      </div>
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Recent Employee Activities */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#7B131E]" />
              <h2 className="text-sm font-bold text-slate-900">
                Recent Employee Activities
              </h2>
            </div>
            <Link
              href="/staff/activities"
              className="text-xs font-semibold text-[#7B131E] hover:underline"
            >
              View All
            </Link>
          </div>
          {activities.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No employee activities logged yet. Sales, unloading, and incentives appear here.
            </p>
          ) : (
            <>
              <div className="divide-y divide-slate-100">
                {activities.slice(0, 5).map((act) => (
                  <div
                    key={act.id}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">
                        {act.employeeName} ·{" "}
                        <span className="font-semibold text-[#7B131E]">
                          {act.activityType}
                        </span>
                      </div>
                      <div className="text-slate-500 truncate">
                        {act.narration || act.activityDate}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      {act.rewardPaise > 0 ? (
                        <div className="font-bold text-emerald-700 tabular-nums">
                          +{formatINR(act.rewardPaise)}
                        </div>
                      ) : (
                        <Badge variant="neutral">Logged</Badge>
                      )}
                      <div className="text-[10px] text-slate-400">
                        {act.activityDate}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {totalActivityRewardsPaise > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Total Employee Incentives</span>
                  <span className="font-bold text-emerald-700 tabular-nums">
                    {formatINR(totalActivityRewardsPaise)}
                  </span>
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
