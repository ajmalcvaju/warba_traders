"use client";

import React, { useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import {
  subscribeLiveWallets,
  subscribeLiveUsers,
  type LiveWalletRecord,
  type LiveUserRecord,
} from "@/lib/firestore-live";
import { formatINR } from "@/lib/utils";

export default function LoyaltyWalletsPage() {
  const [wallets, setWallets] = useState<LiveWalletRecord[]>([]);
  const [users, setUsers] = useState<LiveUserRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u1 = subscribeLiveWallets((rows) => {
      setWallets(rows);
      setLoading(false);
    });
    const u2 = subscribeLiveUsers(setUsers, false);
    return () => {
      u1();
      u2();
    };
  }, []);

  const userMap = new Map(users.map((u) => [u.uid, u]));
  const totalAvailable = wallets.reduce((s, w) => s + Number(w.availablePaise || 0), 0);
  const totalLifetime = wallets.reduce((s, w) => s + Number(w.lifetimePaise || 0), 0);
  const totalRedeemed = wallets.reduce((s, w) => s + Number(w.redeemedPaise || 0), 0);

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Live Loyalty Wallets & Ledger"
        description="Authoritative integer-paise wallet balances synced live from Firestore /loyaltyWallets (server-write only)."
        actions={<Badge variant="success">{wallets.length} Active Wallets</Badge>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <Card className="p-4">
          <div className="text-xs text-slate-500">Total Available Liability</div>
          <div className="text-2xl font-extrabold text-[#7B131E] mt-1 tabular-nums">
            {formatINR(totalAvailable)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Total Lifetime Rewards Credited</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
            {formatINR(totalLifetime)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Total Cash Redeemed</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {formatINR(totalRedeemed)}
          </div>
        </Card>
      </div>

      {loading ? (
        <Card className="p-10 text-center text-xs text-slate-500">
          Loading live plumber wallets from Firestore...
        </Card>
      ) : wallets.length === 0 ? (
        <Card className="p-12 text-center">
          <Wallet className="h-8 w-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">No loyalty wallets credited yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Wallets are created automatically when you approve a plumber&apos;s first ESTIMATE bill.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Plumber</th>
                  <th className="px-5 py-3 font-semibold">Available</th>
                  <th className="px-5 py-3 font-semibold">Pending</th>
                  <th className="px-5 py-3 font-semibold">Lifetime Earned</th>
                  <th className="px-5 py-3 font-semibold">Redeemed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {wallets.map((w) => {
                  const u = userMap.get(w.userId);
                  return (
                    <tr key={w.userId} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">
                          {u?.fullName || w.userId}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {u?.mobile || "—"}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-extrabold text-[#7B131E] tabular-nums">
                        {formatINR(w.availablePaise || 0)}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums text-amber-700">
                        {formatINR(w.pendingPaise || 0)}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-emerald-700 tabular-nums">
                        {formatINR(w.lifetimePaise || 0)}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums text-slate-700">
                        {formatINR(w.redeemedPaise || 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
