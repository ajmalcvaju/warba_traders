"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Truck,
  TrendingUp,
  Wallet,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  Split,
  Users,
} from "lucide-react";
import {
  Badge,
  Card,
  DevModeBanner,
  PageHeader,
} from "@/components/ui/primitives";
import { SuccessModal } from "@/components/ui/success-modal";
import {
  createEmployeeActivityServerSide,
  deleteEmployeeActivityServerSide,
  fetchEmployeeActivitiesServerSide,
  splitEmployeeIncentiveServerSide,
  subscribeLiveEmployees,
  subscribeLiveUsers,
  type LiveEmployeeActivityRecord,
  type LiveEmployeeRecord,
  type LiveUserRecord,
} from "@/lib/firestore-live";
import { formatINR } from "@/lib/utils";

const ACTIVITY_TYPES = [
  { id: "Sales", label: "Sales", placeholder: "e.g., Counter sales for Pullaloor site order #412" },
  { id: "Unloading", label: "Unloading", placeholder: "e.g., Unloaded 250 PVC pipes & fittings from lorry at Pullaloor warehouse" },
  { id: "Loading & Dispatch", label: "Loading & Dispatch", placeholder: "e.g., Loaded sanitaryware & plumbing items for Kozhikode delivery" },
  { id: "Site Delivery", label: "Site Delivery", placeholder: "e.g., Delivered plumbing materials to customer site at Muttanchery" },
  { id: "Stock Arrangement", label: "Stock Arrangement", placeholder: "e.g., Organized electrical & pipe racks in showroom section B" },
  { id: "Field Visit", label: "Field Visit", placeholder: "e.g., Visited 4 plumbing contractors in Pullaloor & Narikkuni area" },
  { id: "Counter Support", label: "Counter Support", placeholder: "e.g., Assisted walk-in customers and prepared product estimates" },
  { id: "Other", label: "Other", placeholder: "Describe the employee activity or task details..." },
] as const;

interface UnifiedEmployeeOption {
  key: string;
  employeeId: string;
  employeeUid?: string;
  fullName: string;
  code: string;
  phone: string;
  designation: string;
  source: "app_user" | "directory";
}

function getActivityBadgeVariant(
  type: string
): "success" | "info" | "warning" | "brand" | "gold" | "neutral" {
  const lower = type.toLowerCase();
  if (lower.includes("incentive split")) return "gold";
  if (lower.includes("sales")) return "success";
  if (lower.includes("unloading") || lower.includes("loading")) return "warning";
  if (lower.includes("delivery") || lower.includes("visit")) return "info";
  if (lower.includes("stock") || lower.includes("counter")) return "brand";
  return "neutral";
}

export default function EmployeeActivitiesPage() {
  const [directoryEmployees, setDirectoryEmployees] = useState<LiveEmployeeRecord[]>([]);
  const [appUsers, setAppUsers] = useState<LiveUserRecord[]>([]);
  const [activities, setActivities] = useState<LiveEmployeeActivityRecord[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Form mode: Single Activity vs Incentive Split
  const [formMode, setFormMode] = useState<"single" | "split">("single");

  // Single Activity form state
  const [selectedEmpKey, setSelectedEmpKey] = useState("");
  const [activityType, setActivityType] = useState<string>("Sales");
  const [customActivityType, setCustomActivityType] = useState("");
  const [activityDate, setActivityDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [salesValueRupees, setSalesValueRupees] = useState("");
  const [narration, setNarration] = useState("");
  const [creditReward, setCreditReward] = useState(true);
  const [rewardRatePercent, setRewardRatePercent] = useState<number>(0.25);
  const [rewardRupees, setRewardRupees] = useState("0");
  const [rewardManuallyEdited, setRewardManuallyEdited] = useState(false);

  // Incentive Split form state
  const [splitAmountRupees, setSplitAmountRupees] = useState("");
  const [splitMode, setSplitMode] = useState<"equal_pool" | "per_person">("equal_pool");
  const [splitScope, setSplitScope] = useState<"all" | "selected" | "all_except">("all");
  const [splitSelectedKeys, setSplitSelectedKeys] = useState<string[]>([]);
  const [splitExcludedKeys, setSplitExcludedKeys] = useState<string[]>([]);
  const [splitNote, setSplitNote] = useState("");
  const [splitDate, setSplitDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [successPopup, setSuccessPopup] = useState<{
    title: string;
    description: string;
  } | null>(null);

  // Filters & Delete Modal
  const [filterEmpKey, setFilterEmpKey] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<LiveEmployeeActivityRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const u1 = subscribeLiveEmployees((rows) => setDirectoryEmployees(rows));
    const u2 = subscribeLiveUsers((rows) => setAppUsers(rows), false);
    return () => {
      u1();
      u2();
    };
  }, []);

  const loadActivities = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoadingActivities(true);
    const res = await fetchEmployeeActivitiesServerSide(isRefresh);
    if (res.ok) {
      setActivities(res.activities);
    }
    setLoadingActivities(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void loadActivities(false);
  }, [loadActivities]);

  // Combine app-registered approved Employees (role === marketing_staff) + /employees directory
  const employeeOptions = useMemo<UnifiedEmployeeOption[]>(() => {
    const list: UnifiedEmployeeOption[] = [];
    const seenPhones = new Set<string>();

    for (const u of appUsers) {
      if (u.role === "marketing_staff" && u.status === "approved") {
        const shortCode = u.uid.slice(0, 6).toUpperCase();
        const normPhone = (u.mobile || "").replace(/\D/g, "").slice(-10);
        if (normPhone) seenPhones.add(normPhone);
        list.push({
          key: `uid:${u.uid}`,
          employeeId: u.uid,
          employeeUid: u.uid,
          fullName: u.fullName || "WARBA Employee",
          code: `WT-EMP-${shortCode}`,
          phone: u.mobile || "",
          designation: "Employee (App Linked)",
          source: "app_user",
        });
      }
    }

    for (const e of directoryEmployees) {
      const normPhone = (e.phone || "").replace(/\D/g, "").slice(-10);
      if (normPhone && seenPhones.has(normPhone)) continue;
      list.push({
        key: `dir:${e.id}`,
        employeeId: e.id,
        fullName: e.fullName || "WARBA Employee",
        code: e.code || `WT-EMP-${e.id.slice(0, 6).toUpperCase()}`,
        phone: e.phone || "",
        designation: e.designation || "Employee",
        source: "directory",
      });
    }

    return list.sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [appUsers, directoryEmployees]);

  useEffect(() => {
    if (!selectedEmpKey && employeeOptions.length > 0) {
      setSelectedEmpKey(employeeOptions[0].key);
    }
  }, [employeeOptions, selectedEmpKey]);

  const selectedEmployee = useMemo(
    () => employeeOptions.find((e) => e.key === selectedEmpKey) ?? null,
    [employeeOptions, selectedEmpKey]
  );

  const splitRecipients = useMemo(() => {
    if (splitScope === "all") return employeeOptions;
    if (splitScope === "selected") {
      const picked = new Set(splitSelectedKeys);
      return employeeOptions.filter((e) => picked.has(e.key));
    }
    const excluded = new Set(splitExcludedKeys);
    return employeeOptions.filter((e) => !excluded.has(e.key));
  }, [employeeOptions, splitScope, splitSelectedKeys, splitExcludedKeys]);

  const splitPreview = useMemo(() => {
    const rawPaise = Math.max(0, Math.round(Number(splitAmountRupees || 0) * 100));
    const count = splitRecipients.length;
    if (count === 0 || rawPaise <= 0) {
      return { count, perPersonPaise: 0, totalPaise: 0 };
    }
    const perPersonPaise =
      splitMode === "per_person" ? rawPaise : Math.floor(rawPaise / count);
    const totalPaise = splitMode === "per_person" ? rawPaise * count : rawPaise;
    return { count, perPersonPaise, totalPaise };
  }, [splitAmountRupees, splitRecipients.length, splitMode]);

  const toggleSplitEmployee = (key: string) => {
    if (splitScope === "selected") {
      setSplitSelectedKeys((prev) =>
        prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
      );
    } else if (splitScope === "all_except") {
      setSplitExcludedKeys((prev) =>
        prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
      );
    }
  };

  const handleSubmitSplit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const rawPaise = Math.max(0, Math.round(Number(splitAmountRupees || 0) * 100));
    if (rawPaise <= 0) {
      setFeedback({
        tone: "error",
        text: "Please enter an incentive amount greater than ₹0.",
      });
      return;
    }
    if (splitRecipients.length === 0) {
      setFeedback({
        tone: "error",
        text: "Please select at least one employee to receive the incentive split.",
      });
      return;
    }

    setSubmitting(true);
    const res = await splitEmployeeIncentiveServerSide({
      totalAmountPaise: rawPaise,
      splitMode,
      targetScope: splitScope,
      activityDate: splitDate,
      narration: splitNote.trim(),
      recipients: splitRecipients.map((r) => ({
        employeeId: r.employeeId,
        employeeUid: r.employeeUid,
        employeeName: r.fullName,
        employeeCode: r.code,
      })),
    });
    setSubmitting(false);

    if (!res.ok) {
      setFeedback({ tone: "error", text: res.error || "Failed to split incentive." });
      return;
    }

    setSuccessPopup({
      title: "Incentive Split Completed Successfully",
      description: `Distributed ${formatINR(res.totalDistributedPaise ?? splitPreview.totalPaise)} (${formatINR(res.perPersonPaise ?? splitPreview.perPersonPaise)} each) across ${res.recipientCount ?? splitRecipients.length} employee(s). Logged in Employee Activities and credited to ${res.creditedCount ?? 0} linked app wallet(s).`,
    });
    setSplitAmountRupees("");
    setSplitNote("");
    void loadActivities(true);
  };

  // Auto-calculate reward from sales value when not manually overridden
  useEffect(() => {
    if (rewardManuallyEdited) return;
    const salesNum = Number(salesValueRupees || 0);
    if (salesNum > 0 && rewardRatePercent > 0) {
      const calc = (salesNum * rewardRatePercent) / 100;
      setRewardRupees(calc.toFixed(2));
    } else if (salesNum <= 0 && activityType === "Sales") {
      setRewardRupees("0");
    }
  }, [salesValueRupees, rewardRatePercent, rewardManuallyEdited, activityType]);

  const applyRatePreset = (rate: number) => {
    setRewardManuallyEdited(false);
    setRewardRatePercent(rate);
    const salesNum = Number(salesValueRupees || 0);
    if (rate <= 0) {
      setRewardRupees("0");
      setCreditReward(false);
    } else {
      setCreditReward(true);
      setRewardRupees(((salesNum * rate) / 100).toFixed(2));
    }
  };

  const handleActivityTypeChange = (nextType: string) => {
    setActivityType(nextType);
    if (nextType !== "Sales" && !salesValueRupees) {
      setRewardManuallyEdited(false);
      setRewardRupees("0");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!selectedEmployee) {
      setFeedback({
        tone: "error",
        text: "Please select an employee first. If none appear, approve a user as Employee or add one in All Employees.",
      });
      return;
    }

    const finalType =
      activityType === "Other"
        ? customActivityType.trim() || "Other"
        : activityType;
    const salesNum = Math.max(0, Number(salesValueRupees || 0));
    const rewardNum = creditReward ? Math.max(0, Number(rewardRupees || 0)) : 0;

    if (!narration.trim() && salesNum <= 0) {
      setFeedback({
        tone: "error",
        text: "Please enter a narration or sales value for this activity.",
      });
      return;
    }

    setSubmitting(true);
    const res = await createEmployeeActivityServerSide({
      employeeId: selectedEmployee.employeeId,
      employeeUid: selectedEmployee.employeeUid,
      employeeName: selectedEmployee.fullName,
      employeeCode: selectedEmployee.code,
      activityType: finalType,
      activityDate,
      salesValuePaise: Math.round(salesNum * 100),
      narration: narration.trim(),
      creditReward: creditReward && rewardNum > 0,
      rewardPaise: Math.round(rewardNum * 100),
      rewardRatePercent:
        salesNum > 0 && rewardNum > 0
          ? Number(((rewardNum / salesNum) * 100).toFixed(2))
          : undefined,
    });
    setSubmitting(false);

    if (!res.ok) {
      setFeedback({ tone: "error", text: res.error || "Failed to save activity." });
      return;
    }

    setSuccessPopup({
      title: "Employee Activity Added Successfully",
      description: res.walletCredited
        ? `Logged ${finalType} for ${selectedEmployee.fullName} and credited ₹${rewardNum.toFixed(2)} to their live reward wallet.`
        : `Logged ${finalType} activity for ${selectedEmployee.fullName} in live Firestore.`,
    });
    setSalesValueRupees("");
    setNarration("");
    setCustomActivityType("");
    setRewardRupees("0");
    setRewardManuallyEdited(false);
    void loadActivities(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteEmployeeActivityServerSide(deleteTarget.id);
    setDeleting(false);
    if (res.ok) {
      setActivities((prev) => prev.filter((a) => a.id !== deleteTarget.id));
    }
    setDeleteTarget(null);
  };

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activities.filter((a) => {
      if (filterEmpKey !== "all") {
        const targetId = filterEmpKey.replace(/^(uid|dir):/, "");
        if (a.employeeId !== targetId && a.employeeUid !== targetId) return false;
      }
      if (filterType !== "all") {
        if (filterType === "Other") {
          const standard = new Set<string>(
            ACTIVITY_TYPES.filter((t) => t.id !== "Other").map((t) => t.id)
          );
          if (standard.has(a.activityType)) return false;
        } else if (a.activityType !== filterType) {
          return false;
        }
      }
      if (q) {
        const hay = `${a.employeeName} ${a.employeeCode} ${a.activityType} ${a.narration} ${a.activityDate}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activities, filterEmpKey, filterType, searchQuery]);

  const stats = useMemo(() => {
    let totalSalesPaise = 0;
    let totalRewardsPaise = 0;
    let opsCount = 0;
    for (const a of filteredActivities) {
      totalSalesPaise += a.salesValuePaise || 0;
      totalRewardsPaise += a.rewardPaise || 0;
      const lower = a.activityType.toLowerCase();
      if (
        lower.includes("unloading") ||
        lower.includes("loading") ||
        lower.includes("delivery") ||
        lower.includes("stock")
      ) {
        opsCount += 1;
      }
    }
    return {
      totalCount: filteredActivities.length,
      totalSalesPaise,
      totalRewardsPaise,
      opsCount,
    };
  }, [filteredActivities]);

  const activePlaceholder =
    ACTIVITY_TYPES.find((t) => t.id === activityType)?.placeholder ??
    "Enter activity details and narration...";

  return (
    <div className="space-y-6">
      <DevModeBanner />
      <PageHeader
        title="Employee Activities & Sales Log"
        description="Record daily employee activities including sales value, unloading, loading, site deliveries, stock work, and optional wallet incentives."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadActivities(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <Link
              href="/staff/employees/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-4 py-2 text-xs font-semibold shadow-sm"
            >
              <UserPlus className="h-4 w-4" />
              Add Employee
            </Link>
          </div>
        }
      />

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Logged Activities
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {stats.totalCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Filtered activity entries
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-[#FDF2F3] text-[#7B131E] flex items-center justify-center shrink-0">
            <ClipboardList className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Total Sales Value
            </div>
            <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
              {formatINR(stats.totalSalesPaise)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Recorded employee sales
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <TrendingUp className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Unloading &amp; Operations
            </div>
            <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
              {stats.opsCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Unloading, loading, delivery, stock
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Truck className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Rewards / Allowances
            </div>
            <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
              {formatINR(stats.totalRewardsPaise)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Credited / recorded incentives
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Wallet className="h-5 w-5" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Add Employee Activity / Incentive Split Card */}
        <Card className="xl:col-span-5 p-5 sm:p-6">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setFormMode("single");
                setFeedback(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-bold transition-all cursor-pointer ${
                formMode === "single"
                  ? "bg-white text-[#7B131E] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Single Activity
            </button>
            <button
              type="button"
              onClick={() => {
                setFormMode("split");
                setFeedback(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-bold transition-all cursor-pointer ${
                formMode === "split"
                  ? "bg-[#7B131E] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Split className="h-3.5 w-3.5" />
              Incentive Split
            </button>
          </div>

          {formMode === "split" ? (
            <form onSubmit={handleSubmitSplit} className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Incentive Split Distribution
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Split an incentive pool across all, selected, or all-except employees.
                  </p>
                </div>
                <Badge variant="gold">Auto-Credit</Badge>
              </div>

              {/* Amount + Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {splitMode === "equal_pool"
                      ? "Total Incentive Amount (₹) *"
                      : "Amount Per Employee (₹) *"}
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={splitAmountRupees}
                    onChange={(e) => setSplitAmountRupees(e.target.value)}
                    placeholder="e.g., 1000"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-mono font-bold text-emerald-700 focus:border-[#7B131E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={splitDate}
                    onChange={(e) => setSplitDate(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:border-[#7B131E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Split Calculation Mode */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSplitMode("equal_pool")}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    splitMode === "equal_pool"
                      ? "bg-[#FDF2F3] text-[#7B131E] border-[#7B131E]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  Split Pool Equally
                </button>
                <button
                  type="button"
                  onClick={() => setSplitMode("per_person")}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    splitMode === "per_person"
                      ? "bg-[#FDF2F3] text-[#7B131E] border-[#7B131E]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  Same Amount to Each
                </button>
              </div>

              {/* Target Audience Scope */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Split To *
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "all", label: "All Employees" },
                      { id: "selected", label: "Selected Only" },
                      { id: "all_except", label: "All Except..." },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSplitScope(opt.id)}
                      className={`rounded-xl border px-2.5 py-2 text-[11px] font-bold transition-all cursor-pointer ${
                        splitScope === opt.id
                          ? "bg-[#7B131E] text-white border-[#7B131E]"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Employee Checklist for Selected / All Except */}
              {splitScope !== "all" && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-700">
                      {splitScope === "selected"
                        ? "Tick employees to INCLUDE:"
                        : "Tick employees to EXCLUDE:"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (splitScope === "selected") {
                          setSplitSelectedKeys(
                            splitSelectedKeys.length === employeeOptions.length
                              ? []
                              : employeeOptions.map((e) => e.key)
                          );
                        } else {
                          setSplitExcludedKeys([]);
                        }
                      }}
                      className="font-semibold text-[#7B131E] hover:underline cursor-pointer"
                    >
                      {splitScope === "selected"
                        ? splitSelectedKeys.length === employeeOptions.length
                          ? "Clear All"
                          : "Select All"
                        : "Clear Excluded"}
                    </button>
                  </div>
                  <div className="max-h-44 overflow-y-auto divide-y divide-slate-200/70 rounded-lg border border-slate-200 bg-white">
                    {employeeOptions.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-400">
                        No employees available.
                      </div>
                    ) : (
                      employeeOptions.map((emp) => {
                        const checked =
                          splitScope === "selected"
                            ? splitSelectedKeys.includes(emp.key)
                            : splitExcludedKeys.includes(emp.key);
                        return (
                          <label
                            key={emp.key}
                            className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-slate-50 cursor-pointer"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleSplitEmployee(emp.key)}
                                className={`h-4 w-4 rounded cursor-pointer ${
                                  splitScope === "all_except"
                                    ? "accent-rose-600"
                                    : "accent-[#7B131E]"
                                }`}
                              />
                              <span className="font-semibold text-slate-800 truncate">
                                {emp.fullName}
                              </span>
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">
                              {emp.code}
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* Note / Narration */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Note / Reason *
                </label>
                <textarea
                  rows={2}
                  required
                  value={splitNote}
                  onChange={(e) => setSplitNote(e.target.value)}
                  placeholder="e.g., Team unloading bonus for Finolex container, Monthly sales target reward..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#7B131E] focus:outline-none resize-none"
                />
              </div>

              {/* Live Split Breakdown Preview */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-900">
                    <Users className="h-3.5 w-3.5" />
                    Recipients ({splitPreview.count})
                  </span>
                  <span className="font-mono font-extrabold text-emerald-800">
                    {formatINR(splitPreview.perPersonPaise)} / employee
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-emerald-800/80">
                  <span>Total Distributed</span>
                  <span className="font-mono font-bold">
                    {formatINR(splitPreview.totalPaise)}
                  </span>
                </div>
                {splitRecipients.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {splitRecipients.map((r) => (
                      <span
                        key={r.key}
                        className="rounded-full bg-white border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-900"
                      >
                        {r.fullName}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {feedback && (
                <div
                  className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                    feedback.tone === "success"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-rose-50 text-rose-800 border border-rose-200"
                  }`}
                >
                  {feedback.tone === "success" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || splitPreview.count === 0 || splitPreview.totalPaise <= 0}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#7B131E] hover:bg-[#961926] disabled:opacity-50 text-white px-4 py-2.5 text-xs font-bold shadow-sm transition-colors cursor-pointer"
              >
                <Split className="h-4 w-4" />
                {submitting
                  ? "Distributing Incentive..."
                  : `Split & Credit ${formatINR(splitPreview.totalPaise)} to ${splitPreview.count} Employee${splitPreview.count === 1 ? "" : "s"}`}
              </button>
            </form>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Add Employee Activity
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Log sales value, unloading, deliveries, or daily work with narration.
                  </p>
                </div>
                <Badge variant="brand">Live Firestore</Badge>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
            {/* Employee Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Select Employee *
              </label>
              {employeeOptions.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                  No employees found yet. Approve a user as{" "}
                  <Link href="/users/pending" className="underline font-semibold">
                    Employee
                  </Link>{" "}
                  or add one in{" "}
                  <Link href="/staff/employees/new" className="underline font-semibold">
                    Add Employee
                  </Link>
                  .
                </div>
              ) : (
                <select
                  value={selectedEmpKey}
                  onChange={(e) => setSelectedEmpKey(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:border-[#7B131E] focus:outline-none"
                >
                  {employeeOptions.map((emp) => (
                    <option key={emp.key} value={emp.key}>
                      {emp.fullName} ({emp.code})
                      {emp.employeeUid ? " · App Wallet Linked" : ""}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Activity Type Pills */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Activity Type *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ACTIVITY_TYPES.map((t) => {
                  const active = activityType === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleActivityTypeChange(t.id)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer border ${
                        active
                          ? "bg-[#7B131E] text-white border-[#7B131E] shadow-xs"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {activityType === "Other" && (
                <input
                  type="text"
                  value={customActivityType}
                  onChange={(e) => setCustomActivityType(e.target.value)}
                  placeholder="Enter custom activity name (e.g., Inventory Audit, Godown Cleaning)"
                  className="mt-2.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-[#7B131E] focus:outline-none"
                />
              )}
            </div>

            {/* Date & Sales Value */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Activity Date *
                </label>
                <input
                  type="date"
                  value={activityDate}
                  onChange={(e) => setActivityDate(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:border-[#7B131E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Sales Value (₹){" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={salesValueRupees}
                  onChange={(e) => {
                    setSalesValueRupees(e.target.value);
                    setRewardManuallyEdited(false);
                  }}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-mono font-semibold text-slate-900 focus:border-[#7B131E] focus:outline-none"
                />
              </div>
            </div>

            {/* Narration */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Narration / Activity Notes *
              </label>
              <textarea
                rows={3}
                value={narration}
                onChange={(e) => setNarration(e.target.value)}
                placeholder={activePlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#7B131E] focus:outline-none resize-none"
              />
            </div>

            {/* Optional Reward / Incentive Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={creditReward}
                    onChange={(e) => setCreditReward(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#7B131E] cursor-pointer"
                  />
                  Include Loyalty Reward / Work Allowance
                </label>
                {selectedEmployee?.employeeUid ? (
                  <Badge variant="success">Auto-credits Wallet</Badge>
                ) : (
                  <Badge variant="neutral">Record Only</Badge>
                )}
              </div>

              {creditReward && (
                <>
                  {Number(salesValueRupees || 0) > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: "0.25% (Default)", rate: 0.25 },
                        { label: "0.5%", rate: 0.5 },
                        { label: "1%", rate: 1 },
                        { label: "₹0 (Log Only)", rate: 0 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => applyRatePreset(preset.rate)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                            !rewardManuallyEdited && rewardRatePercent === preset.rate
                              ? "bg-[#7B131E] text-white border-[#7B131E]"
                              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <div className="text-[11px] text-slate-500">
                      Final Reward / Allowance (₹)
                      <span className="block text-[10px] text-slate-400">
                        Editable — enter any custom amount for sales or unloading.
                      </span>
                    </div>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={rewardRupees}
                      onChange={(e) => {
                        setRewardManuallyEdited(true);
                        setRewardRupees(e.target.value);
                      }}
                      className="w-32 rounded-xl border border-slate-200 bg-white px-3 py-2 text-right font-mono text-xs font-bold text-emerald-700 focus:border-[#7B131E] focus:outline-none"
                    />
                  </div>
                </>
              )}
            </div>

            {feedback && (
              <div
                className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                  feedback.tone === "success"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {feedback.tone === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || employeeOptions.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#7B131E] hover:bg-[#961926] disabled:opacity-50 text-white px-4 py-2.5 text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {submitting ? "Saving Activity..." : "Save Employee Activity"}
            </button>
          </form>
            </>
          )}
        </Card>

        {/* Right: Employee Activity History */}
        <Card className="xl:col-span-7 overflow-hidden">
          <div className="p-5 border-b border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Activity Log History
                </h2>
                <p className="text-xs text-slate-500">
                  Showing {filteredActivities.length} of {activities.length} logged activities
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search narration, employee..."
                    className="rounded-xl border border-slate-200 bg-slate-50 focus:bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800 outline-none focus:border-[#7B131E]"
                  />
                </div>
                <select
                  value={filterEmpKey}
                  onChange={(e) => setFilterEmpKey(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#7B131E]"
                >
                  <option value="all">All Employees</option>
                  {employeeOptions.map((emp) => (
                    <option key={emp.key} value={emp.key}>
                      {emp.fullName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Activity Type Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {["all", "Incentive Split", "Sales", "Unloading", "Loading & Dispatch", "Site Delivery", "Stock Arrangement", "Field Visit", "Other"].map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFilterType(t)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      filterType === t
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {t === "all" ? "All Types" : t}
                  </button>
                )
              )}
            </div>
          </div>

          {loadingActivities ? (
            <div className="p-10 text-center text-xs text-slate-500">
              Loading employee activities from Firestore...
            </div>
          ) : filteredActivities.length === 0 ? (
            <div className="p-12 text-center">
              <ClipboardList className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                No employee activities logged yet
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Use the form on the left to record sales value, unloading, deliveries, or daily work.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date &amp; Employee</th>
                    <th className="px-4 py-3 font-semibold">Activity &amp; Narration</th>
                    <th className="px-4 py-3 font-semibold text-right">Sales Value</th>
                    <th className="px-4 py-3 font-semibold text-right">Reward</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredActivities.map((act) => (
                    <tr key={act.id} className="hover:bg-slate-50/70 align-top">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {act.employeeName}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {act.employeeCode}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {act.activityDate}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 max-w-xs">
                        <Badge variant={getActivityBadgeVariant(act.activityType)}>
                          {act.activityType}
                        </Badge>
                        {act.narration ? (
                          <p className="text-xs text-slate-700 mt-1.5 leading-relaxed whitespace-pre-wrap">
                            {act.narration}
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-400 mt-1 italic">
                            No narration added
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {act.salesValuePaise > 0
                          ? formatINR(act.salesValuePaise)
                          : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {act.rewardPaise > 0 ? (
                          <div>
                            <div className="font-mono font-bold text-emerald-700">
                              +{formatINR(act.rewardPaise)}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {act.walletCredited ? "Wallet Credited" : "Recorded"}
                              {act.rewardRatePercent ? ` · ${act.rewardRatePercent}%` : ""}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(act)}
                          title="Delete activity"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Delete Employee Activity?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to delete the{" "}
              <span className="font-semibold text-slate-900">
                {deleteTarget.activityType}
              </span>{" "}
              log for{" "}
              <span className="font-semibold text-slate-900">
                {deleteTarget.employeeName}
              </span>{" "}
              ({deleteTarget.activityDate})?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void confirmDelete()}
                className="rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {deleting ? "Deleting..." : "Delete Activity"}
              </button>
            </div>
          </div>
        </div>
      )}

      <SuccessModal
        open={successPopup !== null}
        title={successPopup?.title ?? "Done Successfully"}
        description={successPopup?.description ?? ""}
        onClose={() => setSuccessPopup(null)}
      />
    </div>
  );
}
