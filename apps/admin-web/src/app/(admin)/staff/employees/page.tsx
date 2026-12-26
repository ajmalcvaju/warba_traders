"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, IdCard, Plus } from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import {
  subscribeLiveEmployees,
  type LiveEmployeeRecord,
} from "@/lib/firestore-live";

export default function AllEmployeesPage() {
  const [employees, setEmployees] = useState<LiveEmployeeRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeLiveEmployees((rows) => {
      setEmployees(rows);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="All WARBA TRADERS Employees"
        description="Live staff directory synced from Firestore /employees (strictly isolated from Plumber Privilege Cards)."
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
            Click &ldquo;Add Employee&rdquo; to register WARBA TRADERS staff and generate their CR80 Employee ID Card.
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
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70">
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
