"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Cake,
  Calendar,
  Download,
  FileSpreadsheet,
  Gift,
  MessageCircle,
  Phone,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import { BirthdayGreetingModal } from "@/components/birthday-greeting-modal";
import {
  subscribeLiveEmployees,
  subscribeLiveUsers,
  type LiveEmployeeRecord,
  type LiveUserRecord,
} from "@/lib/firestore-live";
import { buildBirthdayDirectory, type BirthdayPerson } from "@/lib/birthdays";
import { getInitials } from "@/lib/utils";

type FilterTab = "all" | "today" | "month" | "plumber" | "employee" | "missing";
type ExportPeriod = "today" | "week" | "month" | "year" | "custom";

const MONTH_FULL_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getBirthdayInRange(
  month: number,
  day: number,
  startDate: Date,
  endDate: Date
): Date | null {
  const startY = startDate.getFullYear();
  const endY = endDate.getFullYear();
  for (let y = startY; y <= endY; y++) {
    const candidate = new Date(y, month, day);
    if (
      candidate.getTime() >= startDate.getTime() &&
      candidate.getTime() <= endDate.getTime()
    ) {
      return candidate;
    }
  }
  return null;
}

export default function BirthdaysPage() {
  const [users, setUsers] = useState<LiveUserRecord[]>([]);
  const [employees, setEmployees] = useState<LiveEmployeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<FilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [greetingTarget, setGreetingTarget] = useState<BirthdayPerson | null>(null);

  // Excel Export modal state
  const [exportOpen, setExportOpen] = useState(false);
  const [exportPeriod, setExportPeriod] = useState<ExportPeriod>("month");
  const [exportRole, setExportRole] = useState<"all" | "Plumber" | "Employee">("all");
  const [exportMonth, setExportMonth] = useState<number>(() => new Date().getMonth());
  const [exportYear, setExportYear] = useState<number>(() => new Date().getFullYear());
  const [customFrom, setCustomFrom] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
  });
  const [customTo, setCustomTo] = useState<string>(() => {
    const d = new Date();
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, "0")}-${String(last.getDate()).padStart(2, "0")}`;
  });

  useEffect(() => {
    const u1 = subscribeLiveUsers((rows) => {
      setUsers(rows);
      setLoading(false);
    }, false);
    const u2 = subscribeLiveEmployees((rows) => {
      setEmployees(rows);
      setLoading(false);
    });
    return () => {
      u1();
      u2();
    };
  }, []);

  const allPeople = useMemo(
    () => buildBirthdayDirectory(users, employees),
    [users, employees]
  );

  const currentMonth = new Date().getMonth();
  const todayList = useMemo(() => allPeople.filter((p) => p.isToday), [allPeople]);
  const thisWeekList = useMemo(
    () => allPeople.filter((p) => p.daysUntil !== null && p.daysUntil <= 7),
    [allPeople]
  );
  const thisMonthList = useMemo(
    () => allPeople.filter((p) => p.birthMonth === currentMonth),
    [allPeople, currentMonth]
  );
  const recordedCount = useMemo(
    () => allPeople.filter((p) => p.daysUntil !== null).length,
    [allPeople]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPeople.filter((p) => {
      if (tab === "today" && !p.isToday) return false;
      if (tab === "month" && p.birthMonth !== currentMonth) return false;
      if (tab === "plumber" && p.roleLabel !== "Plumber") return false;
      if (tab === "employee" && p.roleLabel !== "Employee") return false;
      if (tab === "missing" && p.daysUntil !== null) return false;
      if (q) {
        const hay = `${p.fullName} ${p.phone} ${p.roleLabel} ${p.formattedDob}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allPeople, tab, searchQuery, currentMonth]);

  const exportRows = useMemo(() => {
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const result: {
      person: BirthdayPerson;
      celebrationDate: Date;
      ageInPeriod: number | null;
    }[] = [];

    let rangeStart: Date | null = null;
    let rangeEnd: Date | null = null;
    if (exportPeriod === "custom" && customFrom && customTo) {
      const [fy, fm, fd] = customFrom.split("-").map(Number);
      const [ty, tm, td] = customTo.split("-").map(Number);
      if (fy && fm && fd && ty && tm && td) {
        rangeStart = new Date(fy, fm - 1, fd);
        rangeEnd = new Date(ty, tm - 1, td);
      }
    }

    for (const p of allPeople) {
      if (p.birthMonth === null || p.birthDay === null) continue;
      if (exportRole !== "all" && p.roleLabel !== exportRole) continue;

      let celebDate: Date | null = null;
      if (exportPeriod === "today") {
        if (p.isToday) celebDate = todayMidnight;
      } else if (exportPeriod === "week") {
        if (p.daysUntil !== null && p.daysUntil <= 7) {
          celebDate = new Date(
            todayMidnight.getTime() + p.daysUntil * 24 * 60 * 60 * 1000
          );
        }
      } else if (exportPeriod === "month") {
        if (p.birthMonth === exportMonth) {
          celebDate = new Date(exportYear, p.birthMonth, p.birthDay);
        }
      } else if (exportPeriod === "year") {
        celebDate = new Date(exportYear, p.birthMonth, p.birthDay);
      } else if (exportPeriod === "custom" && rangeStart && rangeEnd) {
        celebDate = getBirthdayInRange(
          p.birthMonth,
          p.birthDay,
          rangeStart,
          rangeEnd
        );
      }

      if (celebDate) {
        const age =
          p.birthYear && p.birthYear > 1920
            ? celebDate.getFullYear() - p.birthYear
            : null;
        result.push({ person: p, celebrationDate: celebDate, ageInPeriod: age });
      }
    }

    return result.sort(
      (a, b) => a.celebrationDate.getTime() - b.celebrationDate.getTime()
    );
  }, [allPeople, exportPeriod, exportRole, exportMonth, exportYear, customFrom, customTo]);

  const handleDownloadExcel = () => {
    const periodLabel =
      exportPeriod === "today"
        ? "Today"
        : exportPeriod === "week"
          ? "Next_7_Days"
          : exportPeriod === "month"
            ? `${MONTH_FULL_NAMES[exportMonth]}_${exportYear}`
            : exportPeriod === "year"
              ? `Year_${exportYear}`
              : `${customFrom}_to_${customTo}`;

    const rowsHtml = exportRows
      .map((item, idx) => {
        const celebFormatted = item.celebrationDate.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
        return `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td>${escapeXml(item.person.fullName)}</td>
            <td>${escapeXml(item.person.roleLabel)}</td>
            <td>${escapeXml(item.person.formattedDob)}</td>
            <td>${escapeXml(celebFormatted)}</td>
            <td style="text-align:center;">${item.ageInPeriod !== null ? item.ageInPeriod : "—"}</td>
            <td style="mso-number-format:'\\@';">${escapeXml(item.person.phone || "—")}</td>
          </tr>
        `;
      })
      .join("");

    const excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:x="urn:schemas-microsoft-com:office:excel"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="UTF-8" />
        <!--[if gte mso 9]><xml>
          <x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
            <x:Name>WARBA Birthdays</x:Name>
            <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
          </x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook>
        </xml><![endif]-->
        <style>
          table { border-collapse: collapse; font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
          th { background-color: #7B131E; color: #FFFFFF; font-weight: bold; padding: 8px 12px; border: 1px solid #CBD5E1; text-align: left; }
          td { padding: 6px 12px; border: 1px solid #CBD5E1; }
          tr:nth-child(even) td { background-color: #F8FAFC; }
        </style>
      </head>
      <body>
        <table>
          <thead>
            <tr>
              <th colspan="7" style="background:#4A050D;font-size:13pt;">
                WARBA TRADERS · Birthdays Report (${escapeXml(periodLabel.replace(/_/g, " "))})
              </th>
            </tr>
            <tr>
              <th>Sl. No</th>
              <th>Full Name</th>
              <th>Role</th>
              <th>Date of Birth</th>
              <th>Birthday Date</th>
              <th>Turning Age</th>
              <th>Mobile Number</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="7" style="text-align:center;">No birthdays found for the selected period.</td></tr>'}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(["\uFEFF", excelHtml], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `WARBA_Birthdays_${periodLabel}.xls`;
    link.click();
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  return (
    <div className="space-y-6">
      <DevModeBanner />
      <PageHeader
        title="Birthdays & Celebrations"
        description="Track birthdays of all Registered Plumbers and WARBA TRADERS Employees with 1-click WhatsApp wishes."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant={todayList.length > 0 ? "brand" : "neutral"}>
              <Cake className="h-3.5 w-3.5" />
              {todayList.length} Birthday{todayList.length === 1 ? "" : "s"} Today
            </Badge>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export to Excel
            </button>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="p-4 flex items-center justify-between gap-3 border-rose-200/80 bg-gradient-to-br from-[#FDF2F3] to-white">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7B131E]">
              Birthdays Today
            </div>
            <div className="text-2xl font-extrabold text-[#7B131E] mt-1 tabular-nums">
              {todayList.length}
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5">
              {todayList.length > 0 ? "Send wishes now!" : "No birthdays today"}
            </div>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-[#7B131E] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Cake className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Next 7 Days
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {thisWeekList.length}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Upcoming this week
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Gift className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              This Month
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {thisMonthList.length}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {new Date().toLocaleDateString("en-GB", { month: "long" })} birthdays
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Calendar className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              DOB Recorded
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {recordedCount} / {allPeople.length}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Plumbers &amp; Employees
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Users className="h-5 w-5" />
          </div>
        </Card>
      </div>

      {/* Today's Celebrations Spotlight */}
      {todayList.length > 0 && (
        <Card className="p-5 border-rose-200 bg-gradient-to-r from-[#FDF2F3] via-white to-amber-50/60">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-4 w-4 text-[#7B131E]" />
            <h2 className="text-sm font-bold text-[#7B131E]">
              Celebrating Today ({todayList.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {todayList.map((p) => (
              <div
                key={p.key}
                className="rounded-2xl border border-rose-200/80 bg-white p-4 shadow-xs flex flex-col justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  {p.photoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={p.photoUrl}
                      alt={p.fullName}
                      className="h-12 w-12 rounded-full object-cover object-top border-2 border-[#7B131E]"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-full bg-[#7B131E] text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {getInitials(p.fullName)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 truncate">
                      {p.fullName}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <Badge variant={p.roleLabel === "Employee" ? "brand" : "info"}>
                        {p.roleLabel}
                      </Badge>
                      {p.turningAge !== null && (
                        <Badge variant="gold">Turns {p.turningAge}</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGreetingTarget(p)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white py-2 px-3 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Greeting Card
                  </button>
                  {p.whatsappWishUrl && (
                    <a
                      href={p.whatsappWishUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 text-xs font-semibold transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Wish
                    </a>
                  )}
                  {p.phone && (
                    <a
                      href={`tel:${p.phone}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 py-2 px-3 text-xs font-semibold transition-colors"
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Filter & Directory Table */}
      <Card className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: `All (${allPeople.length})` },
                { id: "today", label: `Today (${todayList.length})` },
                { id: "month", label: `This Month (${thisMonthList.length})` },
                {
                  id: "plumber",
                  label: `Plumbers (${allPeople.filter((p) => p.roleLabel === "Plumber").length})`,
                },
                {
                  id: "employee",
                  label: `Employees (${allPeople.filter((p) => p.roleLabel === "Employee").length})`,
                },
                {
                  id: "missing",
                  label: `No DOB (${allPeople.length - recordedCount})`,
                },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  tab === item.id
                    ? "bg-[#7B131E] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, phone, date..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800 outline-none focus:border-[#7B131E]"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Loading plumbers &amp; employees birthdays...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Cake className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">
              No matching birthday records
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Birthdays added during Plumber registration or Employee creation appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Person</th>
                  <th className="px-5 py-3 font-semibold">Role</th>
                  <th className="px-5 py-3 font-semibold">Date of Birth</th>
                  <th className="px-5 py-3 font-semibold">Countdown</th>
                  <th className="px-5 py-3 font-semibold">Contact</th>
                  <th className="px-5 py-3 font-semibold text-right">Wish</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr
                    key={p.key}
                    className={`hover:bg-slate-50/70 ${p.isToday ? "bg-[#FDF2F3]/50" : ""}`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {p.photoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={p.photoUrl}
                            alt={p.fullName}
                            className="h-9 w-9 rounded-full object-cover object-top border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="h-9 w-9 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(p.fullName)}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900">{p.fullName}</div>
                          {p.turningAge !== null && (
                            <div className="text-[11px] text-slate-500">
                              {p.isToday
                                ? `Turning ${p.turningAge} today`
                                : `Turning ${p.turningAge}`}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={p.roleLabel === "Employee" ? "brand" : "info"}>
                        {p.roleLabel}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-700">
                      {p.formattedDob}
                    </td>
                    <td className="px-5 py-3.5">
                      {p.isToday ? (
                        <Badge variant="brand">Today!</Badge>
                      ) : p.daysUntil === 1 ? (
                        <Badge variant="warning">Tomorrow</Badge>
                      ) : p.daysUntil !== null && p.daysUntil <= 7 ? (
                        <Badge variant="gold">In {p.daysUntil} days</Badge>
                      ) : p.daysUntil !== null ? (
                        <span className="text-slate-500">In {p.daysUntil} days</span>
                      ) : (
                        <span className="text-slate-400 italic">Not set</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-600">
                      {p.phone || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setGreetingTarget(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#FDF2F3] hover:bg-rose-100 text-[#7B131E] border border-rose-200 px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                        >
                          <Sparkles className="h-3 w-3" />
                          Create Card
                        </button>
                        {p.whatsappWishUrl && (
                          <a
                            href={p.whatsappWishUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold"
                          >
                            <MessageCircle className="h-3 w-3" />
                            Wish
                          </a>
                        )}
                        {p.phone && (
                          <a
                            href={`tel:${p.phone}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 text-[11px] font-semibold"
                          >
                            <Phone className="h-3 w-3" />
                            Call
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <BirthdayGreetingModal
        person={greetingTarget}
        onClose={() => setGreetingTarget(null)}
      />

      {/* Export Birthdays to Excel Modal */}
      {exportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setExportOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Export Birthdays to Excel
                  </h3>
                  <p className="text-xs text-slate-500">
                    Choose a time period and download a formatted Excel sheet.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExportOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Period Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Select Time Period
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: "today", label: "Today" },
                      { id: "week", label: "Week" },
                      { id: "month", label: "Month" },
                      { id: "year", label: "Year" },
                      { id: "custom", label: "Custom" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setExportPeriod(opt.id)}
                      className={`rounded-xl py-2 px-2 text-xs font-bold border transition-colors cursor-pointer ${
                        exportPeriod === opt.id
                          ? "bg-[#7B131E] text-white border-[#7B131E]"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Sub-Controls for Month / Year / Custom */}
              {exportPeriod === "month" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Month
                    </label>
                    <select
                      value={exportMonth}
                      onChange={(e) => setExportMonth(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#7B131E]"
                    >
                      {MONTH_FULL_NAMES.map((m, idx) => (
                        <option key={m} value={idx}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Year
                    </label>
                    <input
                      type="number"
                      min={2020}
                      max={2050}
                      value={exportYear}
                      onChange={(e) =>
                        setExportYear(Number(e.target.value) || new Date().getFullYear())
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono font-semibold text-slate-800 outline-none focus:border-[#7B131E]"
                    />
                  </div>
                </div>
              )}

              {exportPeriod === "year" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Target Year (Full Year Jan – Dec)
                  </label>
                  <input
                    type="number"
                    min={2020}
                    max={2050}
                    value={exportYear}
                    onChange={(e) =>
                      setExportYear(Number(e.target.value) || new Date().getFullYear())
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono font-semibold text-slate-800 outline-none focus:border-[#7B131E]"
                  />
                </div>
              )}

              {exportPeriod === "custom" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      From Date
                    </label>
                    <input
                      type="date"
                      value={customFrom}
                      onChange={(e) => setCustomFrom(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#7B131E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      To Date
                    </label>
                    <input
                      type="date"
                      value={customTo}
                      onChange={(e) => setCustomTo(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#7B131E]"
                    />
                  </div>
                </div>
              )}

              {/* Role Filter */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Include Role
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "all", label: "All (Both)" },
                      { id: "Plumber", label: "Plumbers Only" },
                      { id: "Employee", label: "Employees Only" },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setExportRole(r.id)}
                      className={`rounded-xl py-2 px-2 text-xs font-semibold border transition-colors cursor-pointer ${
                        exportRole === r.id
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Match Summary */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-900">
                  Matching Birthday Records
                </span>
                <span className="rounded-full bg-emerald-600 text-white px-2.5 py-0.5 font-extrabold tabular-nums">
                  {exportRows.length}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setExportOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDownloadExcel}
                  disabled={exportRows.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-4 py-2 text-xs font-bold shadow-sm cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Excel (.xls)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
