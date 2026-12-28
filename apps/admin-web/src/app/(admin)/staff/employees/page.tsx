"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, IdCard, Plus } from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import {
  subscribeLiveEmployees,
  subscribeLiveUsers,
  type LiveEmployeeRecord,
  type LiveUserRecord,
} from "@/lib/firestore-live";

interface UnifiedEmployeeRow {
  key: string;
  code: string;
  fullName: string;
  designation: string;
  department: string;
  phone: string;
  status: string;
  source: "App Linked" | "Directory";
}

export default function AllEmployeesPage() {
  const [directoryEmployees, setDirectoryEmployees] = useState<LiveEmployeeRecord[]>([]);
  const [appUsers, setAppUsers] = useState<LiveUserRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u1 = subscribeLiveEmployees((rows) => {
      setDirectoryEmployees(rows);
      setLoading(false);
    });
    const u2 = subscribeLiveUsers((rows) => {
      setAppUsers(rows);
      setLoading(false);
    }, false);
    return () => {
      u1();
      u2();
    };
  }, []);

  const employees = useMemo<UnifiedEmployeeRow[]>(() => {
    const rows: UnifiedEmployeeRow[] = [];
    const seenPhones = new Set<string>();

    for (const u of appUsers) {
      if (u.role === "marketing_staff") {
        const shortCode = u.uid.slice(0, 6).toUpperCase();
        const normPhone = (u.mobile || "").replace(/\D/g, "").slice(-10);
        if (normPhone) seenPhones.add(normPhone);
        rows.push({
          key: `uid:${u.uid}`,
          code: `WT-EMP-${shortCode}`,
          fullName: u.fullName || "WARBA Employee",
          designation: "Employee",
          department: "WARBA TRADERS Staff",
          phone: u.mobile || "—",
          status:
            u.status === "approved"
              ? "Active"
              : u.status === "suspended"
                ? "Suspended"
                : u.status === "rejected"
                  ? "Rejected"
                  : "Pending",
          source: "App Linked",
        });
      }
    }

    for (const e of directoryEmployees) {
      const normPhone = (e.phone || "").replace(/\D/g, "").slice(-10);
      if (normPhone && seenPhones.has(normPhone)) continue;
      rows.push({
        key: `dir:${e.id}`,
        code: e.code || `WT-EMP-${e.id.slice(0, 6).toUpperCase()}`,
        fullName: e.fullName || "WARBA Employee",
        designation: e.designation || "Employee",
        department: e.department || "WARBA TRADERS Staff",
        phone: e.phone || "—",
        status: e.status || "Active",
        source: "Directory",
      });
    }

    return rows.sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [appUsers, directoryEmployees]);

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="All WARBA TRADERS Employees"
        description="Live directory of approved App Employees and corporate staff (separated from Registered Plumbers)."
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/staff/activities"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-semibold shadow-xs"
            >
              <ClipboardList className="h-4 w-4 text-[#7B131E]" />
              Log Activity
            </Link>
            <Link
              href="/staff/employees/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-4 py-2 text-xs font-semibold shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Add Employee
            </Link>
          </div>
        }
      />

      {loading ? (
        <Card className="p-10 text-center text-xs text-slate-500">
          Loading live employees from Firestore...
        </Card>
      ) : employees.length === 0 ? (
        <Card className="p-12 text-center">
          <IdCard className="h-8 w-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">No employees added yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Approve a user as Employee in Pending Approvals or click &ldquo;Add Employee&rdquo; to register staff.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Employee ID</th>
                  <th className="px-5 py-3 font-semibold">Full Name</th>
                  <th className="px-5 py-3 font-semibold">Designation &amp; Dept</th>
                  <th className="px-5 py-3 font-semibold">Phone</th>
                  <th className="px-5 py-3 font-semibold">Account</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((e) => (
                  <tr key={e.key} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                      {e.code}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {e.fullName}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {e.designation} · {e.department}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-600">{e.phone}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={e.source === "App Linked" ? "info" : "neutral"}>
                        {e.source}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={e.status === "Active" ? "success" : "danger"}>
                        {e.status}
                      </Badge>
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
