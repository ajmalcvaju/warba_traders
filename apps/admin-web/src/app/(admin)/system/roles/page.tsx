"use client";

import React, { useState } from "react";
import { CheckCircle2, UserPlus, X } from "lucide-react";
import { Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import { DEV_RBAC_MATRIX } from "@/lib/dev-fixtures";

export default function AdminRolesPage() {
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Verification Manager");
  const [notice, setNotice] = useState<string | null>(null);

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setNotice(`Administrator invitation queued for ${email.trim()} (${role}).`);
    setEmail("");
    setInviteOpen(false);
  };

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Administrator Accounts & Role Matrix"
        description="Strictly isolated from the Staff & Employee Directory. Only explicit admin accounts can sign in."
        actions={
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-4 py-2 text-xs font-semibold shadow-sm"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Invite Admin
          </button>
        }
      />

      {notice && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Role-Based Access Control Matrix
          </h2>
          <span className="text-xs text-slate-500">4 Active Admin Accounts</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3 font-semibold">Module Permission</th>
                <th className="px-5 py-3 font-semibold text-center">Super Admin</th>
                <th className="px-5 py-3 font-semibold text-center">
                  Verification Manager
                </th>
                <th className="px-5 py-3 font-semibold text-center">
                  Accounts &amp; Payouts
                </th>
                <th className="px-5 py-3 font-semibold text-center">
                  Catalogue Editor
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DEV_RBAC_MATRIX.map((row) => (
                <tr key={row.permission} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4 font-semibold text-slate-800">
                    {row.permission}
                  </td>
                  {[row.superAdmin, row.verification, row.accounts, row.catalogue].map(
                    (allowed, i) => (
                      <td key={i} className="px-5 py-4 text-center">
                        {allowed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 inline-block" />
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    )
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {inviteOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                Invite Administrator Account
              </h3>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Administrator Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@warbatraders.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#7B131E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assigned Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white outline-none focus:border-[#7B131E]"
                >
                  <option>Super Admin</option>
                  <option>Verification Manager</option>
                  <option>Accounts &amp; Payouts</option>
                  <option>Catalogue Editor</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white py-2.5 text-xs font-semibold"
              >
                Send Admin Invitation
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
