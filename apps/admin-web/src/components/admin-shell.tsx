"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { getFirebaseClient, isFirebaseConfigured } from "@/lib/firebase";
import {
  invalidateAllLiveCaches,
  prefetchAdminCoreData,
  subscribeLiveEmployees,
  subscribeLiveUsers,
  subscribeLiveInvoices,
  subscribeLiveInvoiceLocks,
  subscribeLiveRedemptions,
  type LiveEmployeeRecord,
  type LiveUserRecord,
} from "@/lib/firestore-live";
import {
  buildBirthdayDirectory,
  readBirthdayPopupPref,
  saveBirthdayPopupPref,
  type BirthdayPerson,
} from "@/lib/birthdays";
import {
  LayoutDashboard,
  UserCheck,
  Users,
  Cake,
  Package,
  Megaphone,
  FileCheck2,
  Wallet,
  Banknote,
  IdCard,
  ClipboardList,
  QrCode,
  History,
  Settings,
  Search,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  AlertTriangle,
  Menu,
  X,
  Clock,
  MessageCircle,
  Phone,
  Sparkles,
} from "lucide-react";
import { WarbaLogo } from "./warba-logo";
import { BirthdayGreetingModal } from "./birthday-greeting-modal";
import { cn, getInitials } from "@/lib/utils";

type BadgeKey =
  | "pendingUsers"
  | "pendingBills"
  | "duplicateLocks"
  | "pendingRedemptions"
  | "birthdaysToday";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: BadgeKey;
  badgeTone?: "amber" | "rose" | "blue";
}

interface NavGroup {
  section: string;
  items: NavItem[];
} 

const NAV_GROUPS: NavGroup[] = [
  {
    section: "OVERVIEW",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    section: "CUSTOMERS & PLUMBERS",
    items: [
      { label: "Pending Approvals", href: "/users/pending", icon: UserCheck, badgeKey: "pendingUsers", badgeTone: "amber" },
      { label: "All Users", href: "/users", icon: Users },
      { label: "Birthdays", href: "/birthdays", icon: Cake, badgeKey: "birthdaysToday", badgeTone: "rose" },
    ],
  },
  {
    section: "CATALOGUE & MARKETING",
    items: [
      { label: "Product Catalogue", href: "/catalogue/products", icon: Package },
      { label: "Banners & Home", href: "/marketing/banners", icon: Megaphone },
    ],
  },
  {
    section: "BILLS & LOYALTY",
    items: [
      { label: "Invoice Verification", href: "/bills/verification", icon: FileCheck2, badgeKey: "pendingBills", badgeTone: "rose" },
      { label: "Duplicate Alerts", href: "/bills/duplicates", icon: AlertTriangle, badgeKey: "duplicateLocks", badgeTone: "rose" },
      { label: "Loyalty Wallets", href: "/loyalty/wallets", icon: Wallet },
      { label: "Cash Redemptions", href: "/loyalty/redemptions", icon: Banknote, badgeKey: "pendingRedemptions", badgeTone: "blue" },
    ],
  },
  {
    section: "STAFF & IDENTITY",
    items: [
      { label: "All Employees", href: "/staff/employees", icon: IdCard },
      { label: "Employee Activities", href: "/staff/activities", icon: ClipboardList },
      { label: "ID Cards & QR", href: "/staff/id-cards", icon: QrCode },
    ],
  },
  {
    section: "SYSTEM",
    items: [
      { label: "Audit Logs", href: "/system/audit-logs", icon: History },
      { label: "Settings", href: "/system/settings", icon: Settings },
    ],
  },
];

const ROUTE_TITLES: Record<string, { parent: string; current: string }> = {
  "/dashboard": { parent: "Overview", current: "Business Dashboard" },
  "/users/pending": { parent: "Customers & Plumbers", current: "Pending User Approvals" },
  "/users": { parent: "Customers & Plumbers", current: "All Users & Profile" },
  "/birthdays": { parent: "Customers & Plumbers", current: "Birthdays & Celebrations" },
  "/catalogue/products": { parent: "Catalogue & Marketing", current: "Product Catalogue" },
  "/catalogue/products/new": { parent: "Catalogue", current: "Add / Edit Product" },
  "/marketing/banners": { parent: "Catalogue & Marketing", current: "Banners & Mobile Home Builder" },
  "/bills/verification": { parent: "Bills & Loyalty", current: "Invoice Verification Workspace" },
  "/bills/duplicates": { parent: "Bills & Loyalty", current: "Duplicate Alerts & OCR Failures" },
  "/bills/records": { parent: "Bills & Loyalty", current: "Original Billing Records" },
  "/loyalty/wallets": { parent: "Bills & Loyalty", current: "Loyalty Wallets & Ledger" },
  "/loyalty/redemptions": { parent: "Bills & Loyalty", current: "Cash Redemption Review" },
  "/staff/employees": { parent: "Staff & Identity", current: "All Employees" },
  "/staff/employees/new": { parent: "Staff & Identity", current: "Add Employee & Live ID Preview" },
  "/staff/activities": { parent: "Staff & Identity", current: "Employee Activities & Sales Log" },
  "/staff/id-cards": { parent: "Staff & Identity", current: "ID Cards & QR Management" },
  "/reports": { parent: "System", current: "Reports & Analytics Centre" },
  "/system/roles": { parent: "System", current: "Admin Roles & Permissions" },
  "/system/audit-logs": { parent: "System", current: "Audit Logs & Security" },
  "/system/settings": { parent: "System", current: "Application & Business Settings" },
};

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<LiveUserRecord[]>([]);
  const [allEmployees, setAllEmployees] = useState<LiveEmployeeRecord[]>([]);
  const [birthdayPopupOpen, setBirthdayPopupOpen] = useState(false);
  const [greetingModalPerson, setGreetingModalPerson] =
    useState<BirthdayPerson | null>(null);
  const [liveCounts, setLiveCounts] = useState<Record<BadgeKey, number>>({
    pendingUsers: 0,
    pendingBills: 0,
    duplicateLocks: 0,
    pendingRedemptions: 0,
    birthdaysToday: 0,
  });

  const todayBirthdays = useMemo<BirthdayPerson[]>(
    () => buildBirthdayDirectory(allUsers, allEmployees).filter((p) => p.isToday),
    [allUsers, allEmployees]
  );

  useEffect(() => {
    setLiveCounts((prev) =>
      prev.birthdaysToday === todayBirthdays.length
        ? prev
        : { ...prev, birthdaysToday: todayBirthdays.length }
    );
  }, [todayBirthdays.length]);

  useEffect(() => {
    if (todayBirthdays.length === 0) {
      setBirthdayPopupOpen(false);
      return;
    }
    const pref = readBirthdayPopupPref();
    if (pref.dismissed) return;

    const now = Date.now();
    if (!pref.remindAfterMs || now >= pref.remindAfterMs) {
      setBirthdayPopupOpen(true);
      return;
    }

    const delayMs = pref.remindAfterMs - now;
    const timer = window.setTimeout(() => {
      const latestPref = readBirthdayPopupPref();
      if (!latestPref.dismissed) {
        setBirthdayPopupOpen(true);
      }
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [todayBirthdays.length]);

  const handleRemindBirthdayIn1Hr = () => {
    saveBirthdayPopupPref({
      dismissed: false,
      remindAfterMs: Date.now() + 60 * 60 * 1000,
    });
    setBirthdayPopupOpen(false);
  };

  const handleDismissBirthdayToday = () => {
    saveBirthdayPopupPref({ dismissed: true });
    setBirthdayPopupOpen(false);
  };

  useEffect(() => {
    const { auth } = getFirebaseClient();
    if (!auth) return;
    return onAuthStateChanged(auth, (user) => {
      setAdminUser(user);
      if (user) {
        invalidateAllLiveCaches();
      }
    });
  }, []);

  useEffect(() => {
    const u1 = subscribeLiveUsers(
      (rows) => {
        setAllUsers(rows);
        setLiveCounts((prev) => ({
          ...prev,
          pendingUsers: rows.filter((r) => r.status === "pending").length,
        }));
      },
      false
    );
    const u2 = subscribeLiveInvoices((rows) =>
      setLiveCounts((prev) => ({
        ...prev,
        pendingBills: rows.filter((r) => r.status === "pending_review").length,
      }))
    );
    const u3 = subscribeLiveInvoiceLocks((rows) => {
      const uniqueBills = new Set(
        rows.map(
          (r) =>
            (r.billNumber && r.billNumber.trim().toUpperCase()) ||
            (r.invoiceId && r.invoiceId.trim()) ||
            r.id
        )
      );
      setLiveCounts((prev) => ({ ...prev, duplicateLocks: uniqueBills.size }));
    });
    const u4 = subscribeLiveRedemptions((rows) =>
      setLiveCounts((prev) => ({
        ...prev,
        pendingRedemptions: rows.filter((r) => r.status === "pending").length,
      }))
    );
    const u5 = subscribeLiveEmployees((rows) => setAllEmployees(rows));
    prefetchAdminCoreData();
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, []);

  const handleSignOut = async () => {
    const { auth } = getFirebaseClient();
    if (auth) {
      await signOut(auth);
    }
    router.push("/login");
  };

  const breadcrumb = ROUTE_TITLES[pathname] ?? {
    parent: "WARBA TRADERS",
    current: "Super Admin",
  };

  const renderNav = () => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.section}>
          {!collapsed && (
            <div className="px-2.5 mb-1.5 text-[10px] font-bold tracking-wider text-slate-400">
              {group.section}
            </div>
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/users" &&
                  item.href !== "/staff/employees" &&
                  pathname.startsWith(item.href + "/"));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "group flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium transition-all duration-150",
                    isActive
                      ? "bg-[#FDF2F3] text-[#7B131E] font-semibold shadow-[inset_0_0_0_1px_rgba(123,19,30,0.12)]"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive
                          ? "text-[#7B131E]"
                          : "text-slate-400 group-hover:text-slate-700"
                      )}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!collapsed &&
                    item.badgeKey !== undefined &&
                    liveCounts[item.badgeKey] > 0 && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                          item.badgeTone === "amber" && "bg-amber-100 text-amber-800",
                          item.badgeTone === "rose" && "bg-rose-100 text-[#7B131E]",
                          item.badgeTone === "blue" && "bg-blue-100 text-blue-700"
                        )}
                      >
                        {liveCounts[item.badgeKey]}
                      </span>
                    )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FB]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col border-r border-slate-200/80 bg-white sticky top-0 h-screen transition-all duration-200 z-30",
          collapsed ? "w-[74px]" : "w-[258px]"
        )}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
          <Link href="/dashboard" className="min-w-0">
            <WarbaLogo size={36} showText={!collapsed} subtitle="Super Admin" />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label="Toggle sidebar"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderNav()}

        {!collapsed && (
          <div className="p-3 border-t border-slate-100">
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">
                  Pullaloor Branch
                </span>
                <span className="h-2 w-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                OCR &amp; WhatsApp Sync Active
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-2xl z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
              <WarbaLogo size={34} showText subtitle="Super Admin" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">{breadcrumb.parent}</span>
              <span className="text-slate-300 hidden sm:inline">&rsaquo;</span>
              <span className="font-semibold text-slate-900 truncate">
                {breadcrumb.current}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative hidden md:block w-64 xl:w-72">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search bills, users, SKUs, staff..."
                className="w-full rounded-xl bg-slate-100/90 border border-transparent focus:border-[#7B131E]/30 focus:bg-white pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition-all"
              />
            </div>

            <Link
              href="/bills/verification"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-3.5 py-2 text-xs font-semibold shadow-sm transition-colors"
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Verify Bills</span>
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsOpen((o) => !o)}
                className="relative rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 transition-colors"
                title="Live Notifications"
              >
                <Bell className="h-4 w-4" />
                {liveCounts.pendingUsers +
                  liveCounts.pendingBills +
                  liveCounts.pendingRedemptions +
                  liveCounts.birthdaysToday >
                  0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#7B131E] text-white text-[10px] font-bold flex items-center justify-center">
                    {liveCounts.pendingUsers +
                      liveCounts.pendingBills +
                      liveCounts.pendingRedemptions +
                      liveCounts.birthdaysToday}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setAlertsOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-slate-200 shadow-2xl z-40 p-3 space-y-1.5">
                    <div className="px-2 py-1 flex items-center justify-between border-b border-slate-100">
                      <span className="text-xs font-bold text-slate-900">
                        Live Action Notifications
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-700">
                        Real-time
                      </span>
                    </div>
                    <Link
                      href="/loyalty/redemptions"
                      onClick={() => setAlertsOpen(false)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 hover:bg-slate-50 text-xs"
                    >
                      <span className="flex items-center gap-2 font-semibold text-slate-800">
                        <Banknote className="h-4 w-4 text-blue-600" />
                        Cash Redemptions
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          liveCounts.pendingRedemptions > 0
                            ? "bg-blue-100 text-blue-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {liveCounts.pendingRedemptions} pending
                      </span>
                    </Link>
                    <Link
                      href="/bills/verification"
                      onClick={() => setAlertsOpen(false)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 hover:bg-slate-50 text-xs"
                    >
                      <span className="flex items-center gap-2 font-semibold text-slate-800">
                        <FileCheck2 className="h-4 w-4 text-rose-600" />
                        Bill Verifications
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          liveCounts.pendingBills > 0
                            ? "bg-rose-100 text-rose-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {liveCounts.pendingBills} pending
                      </span>
                    </Link>
                    <Link
                      href="/users/pending"
                      onClick={() => setAlertsOpen(false)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 hover:bg-slate-50 text-xs"
                    >
                      <span className="flex items-center gap-2 font-semibold text-slate-800">
                        <UserCheck className="h-4 w-4 text-amber-600" />
                        Plumber Approvals
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          liveCounts.pendingUsers > 0
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {liveCounts.pendingUsers} pending
                      </span>
                    </Link>
                    <Link
                      href="/birthdays"
                      onClick={() => setAlertsOpen(false)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 hover:bg-slate-50 text-xs"
                    >
                      <span className="flex items-center gap-2 font-semibold text-slate-800">
                        <Cake className="h-4 w-4 text-[#7B131E]" />
                        Birthdays Today
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          liveCounts.birthdaysToday > 0
                            ? "bg-rose-100 text-[#7B131E]"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {liveCounts.birthdaysToday} today
                      </span>
                    </Link>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-xl hover:bg-slate-100/80 transition-colors"
              title="Sign Out"
            >
              <div className="h-8 w-8 rounded-full bg-[#7B131E] text-white text-xs font-bold flex items-center justify-center">
                {adminUser?.email ? adminUser.email.slice(0, 2).toUpperCase() : "WT"}
              </div>
              <div className="hidden xl:block text-left leading-tight">
                <div className="text-xs font-semibold text-slate-900">
                  {adminUser?.email ?? "Sign In"}
                </div>
                <div className="text-[10px] text-emerald-700 font-medium">
                  {isFirebaseConfigured ? "Live · warba-traders" : "Local Mode"}
                </div>
              </div>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-7 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Today's Birthday Reminder Popup Modal */}
      {birthdayPopupOpen && todayBirthdays.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[3px]"
            onClick={handleRemindBirthdayIn1Hr}
          />
          <div className="relative z-10 w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-rose-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-gradient-to-r from-[#7B131E] via-[#961926] to-[#5A050C] px-6 py-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                  <Cake className="h-6 w-6 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold tracking-tight">
                    Today&apos;s Birthdays at WARBA TRADERS!
                  </h3>
                  <p className="text-xs text-rose-100 mt-0.5">
                    {todayBirthdays.length}{" "}
                    {todayBirthdays.length === 1 ? "person is" : "people are"}{" "}
                    celebrating their birthday today
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRemindBirthdayIn1Hr}
                aria-label="Close"
                className="rounded-xl p-1.5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 max-h-[52vh] overflow-y-auto space-y-2.5">
              {todayBirthdays.map((p) => (
                <div
                  key={p.key}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {p.photoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={p.photoUrl}
                        alt={p.fullName}
                        className="h-11 w-11 rounded-full object-cover object-top border-2 border-[#7B131E] shrink-0"
                      />
                    ) : (
                      <div className="h-11 w-11 rounded-full bg-[#7B131E] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(p.fullName)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">
                        {p.fullName}
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-[#7B131E]">
                          {p.roleLabel}
                        </span>
                        {p.turningAge !== null && (
                          <span>· Turns {p.turningAge}</span>
                        )}
                        {p.phone && <span className="font-mono">· {p.phone}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setBirthdayPopupOpen(false);
                        setGreetingModalPerson(p);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Card
                    </button>
                    {p.whatsappWishUrl && (
                      <a
                        href={p.whatsappWishUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 text-[11px] font-semibold"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Wish
                      </a>
                    )}
                    {p.phone && (
                      <a
                        href={`tel:${p.phone}`}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 p-1.5"
                        title="Call"
                      >
                        <Phone className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <Link
                href="/birthdays"
                onClick={() => setBirthdayPopupOpen(false)}
                className="text-xs font-bold text-[#7B131E] hover:underline text-center sm:text-left"
              >
                View All Birthdays &rarr;
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRemindBirthdayIn1Hr}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Remind After 1 Hr
                </button>
                <button
                  type="button"
                  onClick={handleDismissBirthdayToday}
                  className="flex-1 sm:flex-none rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Don&apos;t Show Again
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <BirthdayGreetingModal
        person={greetingModalPerson}
        onClose={() => setGreetingModalPerson(null)}
      />
    </div>
  );
}
