"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  RotateCw,
  FileDown,
  ImageDown,
  Printer,
  ShieldCheck,
  RefreshCw,
  Ban,
  Upload,
  Search,
  ZoomIn,
  ZoomOut,
  Save,
  CreditCard,
  Eye,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Copy,
  Check,
  Phone,
} from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { ImagePreviewModal } from "@/components/ui/image-preview-modal";
import { VerticalWarbaCard } from "@/components/vertical-warba-card";
import {
  type DigitalCardData,
  downloadCardPdf,
  downloadCardPng300Dpi,
  getCardVerificationUrl,
} from "@/lib/card-export";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import {
  fetchLiveBusinessSettings,
  subscribeLiveEmployees,
  subscribeLiveUsers,
  syncDigitalCardToFirestore,
  updateUserStatusLive,
  type LiveBusinessSettings,
  type LiveEmployeeRecord,
  type LiveUserRecord,
} from "@/lib/firestore-live";
import { cn } from "@/lib/utils";

interface StudioCardRecord extends DigitalCardData {
  sourceUid?: string;
  sourceEmployeeId?: string;
}

function formatDateEnGb(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function toDateInputValue(value: string): string {
  const trimmed = value.trim();
  if (
    !trimmed ||
    trimmed.toLowerCase() === "n/a" ||
    trimmed.toLowerCase() === "not provided"
  ) {
    return "";
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "";
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDateInputToCard(isoDate: string): string {
  if (!isoDate) return "N/A";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return "N/A";
  return formatDateEnGb(new Date(y, m - 1, d));
}

function mapPlumberToCard(
  u: LiveUserRecord,
  settings: LiveBusinessSettings | null
): StudioCardRecord {
  const isMarketing = u.role === "marketing_staff";
  const shortCode = u.uid.slice(0, 6).toUpperCase();
  const memberId = isMarketing
    ? `WT-EMP-${shortCode}`
    : `WT-PLB-${shortCode}`;
  let issuedOn = "Pending";
  let validTill = "10 yrs from approval";
  if (u.approvedAt?.seconds) {
    const approvedDate = new Date(u.approvedAt.seconds * 1000);
    const valid10 = new Date(
      approvedDate.getFullYear() + 10,
      approvedDate.getMonth(),
      approvedDate.getDate()
    );
    issuedOn = formatDateEnGb(approvedDate);
    validTill = formatDateEnGb(valid10);
  }
  const status: DigitalCardData["status"] =
    u.status === "approved"
      ? "active"
      : u.status === "pending"
        ? "awaiting_issuance"
        : "revoked";

  return {
    token: memberId,
    cardType: isMarketing ? "employee_id" : "plumber_privilege",
    cardCode: memberId,
    fullName:
      u.fullName || (isMarketing ? "WARBA Employee" : "WARBA Plumber"),
    designation: isMarketing ? "Employee" : "Registered Plumber",
    department: isMarketing
      ? "WARBA TRADERS Staff"
      : "Authorized Trade Member (Not an Employee)",
    dateOfBirth: u.dateOfBirth?.trim() || "N/A",
    bloodGroup: u.bloodGroup?.trim() || "N/A",
    issuedOn,
    validTill,
    status,
    mobile: u.mobile,
    photoDataUrl: u.photoUrl || undefined,
    branchAddress:
      settings?.idCardAddress || "Muttanchery Road, Pullaloor, Calicut",
    contactPhones: settings?.idCardPhones || "8089983111 | 8714053111",
    verifyBaseUrl: settings?.verifyBaseUrl || undefined,
    sourceUid: u.uid,
  };
}

function mapEmployeeToCard(
  e: LiveEmployeeRecord,
  settings: LiveBusinessSettings | null
): StudioCardRecord {
  const empCode = e.code || `WT-EMP-${e.id.slice(0, 4).toUpperCase()}`;
  const now = new Date();
  const valid3 = new Date(now.getFullYear() + 3, now.getMonth(), now.getDate());
  return {
    token: empCode,
    cardType: "employee_id",
    cardCode: empCode,
    fullName: e.fullName || "WARBA Staff",
    designation: e.designation || "Staff Member",
    department: e.department || "Operations",
    dateOfBirth: e.dateOfBirth?.trim() || "N/A",
    bloodGroup: e.bloodGroup?.trim() || "N/A",
    issuedOn: e.issuedOn?.trim() || formatDateEnGb(now),
    validTill: e.validTill?.trim() || formatDateEnGb(valid3),
    status: e.status?.toLowerCase() === "active" ? "active" : "revoked",
    mobile: e.phone,
    photoDataUrl: e.photoUrl || undefined,
    branchAddress:
      settings?.idCardAddress || "Muttanchery Road, Pullaloor, Calicut",
    contactPhones: settings?.idCardPhones || "8089983111 | 8714053111",
    verifyBaseUrl: settings?.verifyBaseUrl || undefined,
    sourceEmployeeId: e.id,
  };
}

export default function IdCardsStudioPage() {
  const [liveUsers, setLiveUsers] = useState<LiveUserRecord[]>([]);
  const [liveEmployees, setLiveEmployees] = useState<LiveEmployeeRecord[]>([]);
  const [settings, setSettings] = useState<LiveBusinessSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [overrides, setOverrides] = useState<Record<string, Partial<StudioCardRecord>>>({});
  const [selectedKey, setSelectedKey] = useState<string>("");
  const [filterType, setFilterType] = useState<
    "all" | "plumber_privilege" | "employee_id"
  >("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "awaiting_issuance" | "revoked"
  >("all");
  const [search, setSearch] = useState("");
  const [side, setSide] = useState<"front" | "back">("front");
  const [zoom, setZoom] = useState(1);
  const [includeBleed, setIncludeBleed] = useState(false);
  const [exportMsg, setExportMsg] = useState<{
    tone: "success" | "warning" | "error";
    text: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewPhotoOpen, setPreviewPhotoOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    null | "approve" | "revoke" | "reactivate" | "regenerate_qr"
  >(null);

  useEffect(() => {
    let usersLoaded = false;
    let empsLoaded = false;
    const checkDone = () => {
      if (usersLoaded && empsLoaded) setLoading(false);
    };

    fetchLiveBusinessSettings().then((s) => setSettings(s));
    const unsubUsers = subscribeLiveUsers((rows) => {
      setLiveUsers(rows);
      usersLoaded = true;
      checkDone();
    });
    const unsubEmps = subscribeLiveEmployees((rows) => {
      setLiveEmployees(rows);
      empsLoaded = true;
      checkDone();
    });
    return () => {
      unsubUsers();
      unsubEmps();
    };
  }, []);

  const cards = useMemo<StudioCardRecord[]>(() => {
    const base: StudioCardRecord[] = [
      ...liveUsers.map((u) => mapPlumberToCard(u, settings)),
      ...liveEmployees.map((e) => mapEmployeeToCard(e, settings)),
    ];
    const merged = base.map((c) => {
      const key = c.sourceUid || c.sourceEmployeeId || c.cardCode;
      const ov = overrides[key];
      return ov ? { ...c, ...ov } : c;
    });
    const statusOrder: Record<DigitalCardData["status"], number> = {
      active: 0,
      awaiting_issuance: 1,
      revoked: 2,
      expired: 3,
    };
    return merged.sort((a, b) => {
      const diff = statusOrder[a.status] - statusOrder[b.status];
      if (diff !== 0) return diff;
      return a.fullName.localeCompare(b.fullName);
    });
  }, [liveUsers, liveEmployees, settings, overrides]);

  const filteredList = useMemo(() => {
    return cards.filter((c) => {
      const typeOk = filterType === "all" || c.cardType === filterType;
      const statusOk = statusFilter === "all" || c.status === statusFilter;
      const q = search.trim().toLowerCase();
      const searchOk =
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.cardCode.toLowerCase().includes(q) ||
        (c.mobile ?? "").toLowerCase().includes(q);
      return typeOk && statusOk && searchOk;
    });
  }, [cards, filterType, statusFilter, search]);

  const activeCard = useMemo<StudioCardRecord | null>(() => {
    if (cards.length === 0) return null;
    if (selectedKey) {
      const match = cards.find(
        (c) => (c.sourceUid || c.sourceEmployeeId || c.cardCode) === selectedKey
      );
      if (match) return match;
    }
    return filteredList[0] ?? cards[0] ?? null;
  }, [cards, filteredList, selectedKey]);

  const activeKey = activeCard
    ? activeCard.sourceUid || activeCard.sourceEmployeeId || activeCard.cardCode
    : "";

  const isCardActive = activeCard?.status === "active";

  const updateActive = (patch: Partial<StudioCardRecord>) => {
    if (!activeKey) return;
    setOverrides((prev) => ({
      ...prev,
      [activeKey]: { ...(prev[activeKey] || {}), ...patch },
    }));
  };

  const syncCardNow = async (
    cardToSync: StudioCardRecord,
    successText: string
  ) => {
    setSaving(true);
    const res = await syncDigitalCardToFirestore({
      token: cardToSync.token,
      cardType: cardToSync.cardType,
      cardCode: cardToSync.cardCode,
      fullName: cardToSync.fullName,
      designation: cardToSync.designation,
      department: cardToSync.department,
      branchAddress: cardToSync.branchAddress,
      validTill: cardToSync.validTill,
      status: cardToSync.status,
      photoUrl: cardToSync.photoDataUrl,
      dateOfBirth: cardToSync.dateOfBirth,
      bloodGroup: cardToSync.bloodGroup,
      sourceUid: cardToSync.sourceUid,
      sourceEmployeeId: cardToSync.sourceEmployeeId,
    });
    setSaving(false);
    setExportMsg(
      res.ok
        ? { tone: "success", text: successText }
        : { tone: "error", text: res.error || "Failed to sync card." }
    );
    return res.ok;
  };

  const handleSaveAndSync = async () => {
    if (!activeCard) return;
    await syncCardNow(
      activeCard,
      `Saved & synced ${activeCard.fullName} (${activeCard.cardCode}) to live Firestore & public QR verification.`
    );
  };

  const handleConfirmModalAction = async () => {
    if (!activeCard || !confirmAction) return;
    const action = confirmAction;
    setSaving(true);

    if (action === "approve" && activeCard.sourceUid) {
      const res = await updateUserStatusLive(activeCard.sourceUid, "approved");
      if (!res.ok) {
        setSaving(false);
        setConfirmAction(null);
        setExportMsg({
          tone: "error",
          text: res.error || "Failed to approve plumber account.",
        });
        return;
      }
      const now = new Date();
      const valid10 = new Date(
        now.getFullYear() + 10,
        now.getMonth(),
        now.getDate()
      );
      const updated: StudioCardRecord = {
        ...activeCard,
        status: "active",
        issuedOn: formatDateEnGb(now),
        validTill: formatDateEnGb(valid10),
      };
      updateActive({
        status: "active",
        issuedOn: updated.issuedOn,
        validTill: updated.validTill,
      });
      await syncCardNow(
        updated,
        `Approved ${updated.fullName} & issued Privilege Card ${updated.cardCode} (valid till ${updated.validTill}).`
      );
      setConfirmAction(null);
      return;
    }

    if (action === "revoke" || action === "reactivate") {
      const nextStatus: DigitalCardData["status"] =
        action === "revoke" ? "revoked" : "active";
      const updated: StudioCardRecord = { ...activeCard, status: nextStatus };
      updateActive({ status: nextStatus });
      await syncCardNow(
        updated,
        nextStatus === "revoked"
          ? `Revoked card ${updated.cardCode} and updated live QR verification status.`
          : `Reactivated card ${updated.cardCode} and restored live QR verification.`
      );
      setConfirmAction(null);
      return;
    }

    if (action === "regenerate_qr") {
      const nextToken = `${activeCard.cardCode}-${Math.floor(100 + Math.random() * 900)}`;
      const updated: StudioCardRecord = {
        ...activeCard,
        token: nextToken,
        status: "active",
      };
      updateActive({ token: nextToken, status: "active" });
      await syncCardNow(
        updated,
        `Generated new live QR verification token (${nextToken}) for ${updated.fullName}.`
      );
      setConfirmAction(null);
      return;
    }

    setSaving(false);
    setConfirmAction(null);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeCard) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateActive({ photoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);

    try {
      setExportMsg({
        tone: "warning",
        text: "Uploading portrait photo via signed Cloudinary endpoint...",
      });
      const uploaded = await uploadImageToCloudinary(
        file,
        "warba_traders/id_cards",
        "c_fill,g_face,w_400,h_480,f_auto,q_auto"
      );
      updateActive({ photoDataUrl: uploaded.optimizedUrl });
      await syncDigitalCardToFirestore({
        token: activeCard.token,
        cardType: activeCard.cardType,
        cardCode: activeCard.cardCode,
        fullName: activeCard.fullName,
        designation: activeCard.designation,
        department: activeCard.department,
        branchAddress: activeCard.branchAddress,
        validTill: activeCard.validTill,
        status: activeCard.status,
        photoUrl: uploaded.optimizedUrl,
        dateOfBirth: activeCard.dateOfBirth,
        bloodGroup: activeCard.bloodGroup,
        sourceUid: activeCard.sourceUid,
        sourceEmployeeId: activeCard.sourceEmployeeId,
      });
      setExportMsg({
        tone: "success",
        text: `Photo uploaded to Cloudinary (${uploaded.publicId}) and synced live to ${activeCard.fullName}.`,
      });
    } catch (err) {
      setExportMsg({
        tone: "error",
        text:
          err instanceof Error
            ? `Cloudinary upload warning: ${err.message}`
            : "Local preview loaded; Cloudinary upload failed.",
      });
    }
  };

  const handleExportPdf = async (mode: "front" | "back" | "combined" | "a4") => {
    if (!activeCard || !isCardActive) return;
    await downloadCardPdf(activeCard, mode, includeBleed);
    setExportMsg({
      tone: "success",
      text: `Downloaded genuine ${mode.toUpperCase()} CR80 PDF for ${activeCard.cardCode}.`,
    });
  };

  const handleExportPng = async () => {
    if (!activeCard || !isCardActive) return;
    await downloadCardPng300Dpi(activeCard, side);
    setExportMsg({
      tone: "success",
      text: `Downloaded 300 DPI PNG (${side.toUpperCase()}, 638×1011 px) for ${activeCard.cardCode}.`,
    });
  };

  const handleCopyVerifyUrl = async () => {
    if (!activeCard) return;
    try {
      await navigator.clipboard.writeText(getCardVerificationUrl(activeCard));
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const plumberCount = cards.filter((c) => c.cardType === "plumber_privilege").length;
  const employeeCount = cards.filter((c) => c.cardType === "employee_id").length;
  const activeCount = cards.filter((c) => c.status === "active").length;
  const pendingCount = cards.filter((c) => c.status === "awaiting_issuance").length;
  const revokedCount = cards.filter((c) => c.status === "revoked").length;

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Vertical CR80 Privilege & Employee ID Card Studio"
        description="Live-synced Plumber Privilege Cards (WT-PLB-) and Employee ID Cards (WT-EMP-) from Firestore with real QR verification, CR80 PDFs (54×85.6mm), and 300 DPI PNG exports."
        actions={
          activeCard ? (
            <a
              href={getCardVerificationUrl(activeCard)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-4 py-2 text-xs font-semibold shadow-sm"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Open Public QR Verification
              <ExternalLink className="h-3 w-3 opacity-80" />
            </a>
          ) : undefined
        }
      />

      {exportMsg && (
        <div
          className={cn(
            "mb-4 rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-3",
            exportMsg.tone === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : exportMsg.tone === "warning"
                ? "bg-amber-50 border-amber-200 text-amber-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
          )}
        >
          <span>{exportMsg.text}</span>
          <button
            type="button"
            onClick={() => setExportMsg(null)}
            className="hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Live Card Selector Bar */}
      <Card className="p-4 mb-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                ["all", `All Cards (${cards.length})`],
                ["plumber_privilege", `Plumber Privilege Cards (${plumberCount})`],
                ["employee_id", `Employee ID Cards (${employeeCount})`],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilterType(val)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors",
                  filterType === val
                    ? "bg-[#FDF2F3] text-[#7B131E] border-rose-200"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                )}
              >
                {label}
              </button>
            ))}

            <span className="h-4 w-px bg-slate-200 mx-1 hidden sm:inline-block" />

            {(
              [
                ["all", "All Status"],
                ["active", `Active (${activeCount})`],
                ["awaiting_issuance", `Pending (${pendingCount})`],
                ["revoked", `Revoked (${revokedCount})`],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={cn(
                  "rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors",
                  statusFilter === val
                    ? val === "active"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : val === "awaiting_issuance"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : val === "revoked"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, or mobile..."
              className="w-full rounded-xl border border-slate-200 pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[#7B131E]"
            />
          </div>
        </div>

        <div className="w-full flex gap-2 overflow-x-auto pb-1">
          {loading ? (
            <div className="text-xs text-slate-500 py-2">
              Loading live Plumber &amp; Employee cards from Firestore...
            </div>
          ) : filteredList.length === 0 ? (
            <div className="text-xs text-slate-500 py-2">
              No matching live cards found for this filter.
            </div>
          ) : (
            filteredList.map((c) => {
              const key = c.sourceUid || c.sourceEmployeeId || c.cardCode;
              const selected = key === activeKey;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedKey(key)}
                  className={cn(
                    "rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all shrink-0 min-w-[205px]",
                    selected
                      ? "border-[#7B131E] bg-[#FDF2F3]/80 shadow-xs"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 truncate">
                      {c.fullName}
                    </span>
                    <Badge
                      variant={
                        c.status === "active"
                          ? "success"
                          : c.status === "awaiting_issuance"
                            ? "warning"
                            : "danger"
                      }
                    >
                      {c.status === "awaiting_issuance" ? "pending" : c.status}
                    </Badge>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    {c.cardCode}
                  </div>
                  {c.mobile && (
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Phone className="h-2.5 w-2.5 text-slate-400" />
                      <span>{c.mobile}</span>
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </Card>

      {!activeCard ? (
        <Card className="p-10 text-center">
          <CreditCard className="h-9 w-9 text-slate-300 mx-auto mb-3" />
          <div className="text-sm font-bold text-slate-800">
            No Live Plumbers or Employees Found Yet
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Register a plumber from the mobile app or Users page, or add a staff member in Employees. Their CR80 Privilege Card or Employee ID Card will appear here automatically.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Live Card Form */}
          <Card className="lg:col-span-6 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Card Details &amp; Identity Controls
                </h2>
                {activeCard.mobile && (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Registered Mobile: <span className="font-mono font-semibold text-slate-700">{activeCard.mobile}</span>
                  </p>
                )}
              </div>
              <Badge
                variant={
                  activeCard.cardType === "plumber_privilege" ? "brand" : "info"
                }
              >
                {activeCard.cardType === "plumber_privilege"
                  ? "Plumber Privilege Card"
                  : "Employee ID Card"}
              </Badge>
            </div>

            {activeCard.status === "awaiting_issuance" && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900">
                    <div className="font-bold">Account Pending Approval</div>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      Approve this plumber to activate their Privilege Card, set the official 10-year validity, and unlock PDF/PNG exports.
                    </p>
                  </div>
                </div>
                {activeCard.sourceUid && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmAction("approve")}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 shadow-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve &amp; Issue Card
                  </button>
                )}
              </div>
            )}

            {activeCard.status === "revoked" && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Ban className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-rose-900">
                    <div className="font-bold">Card Revoked</div>
                    <p className="text-[11px] text-rose-800 mt-0.5">
                      Public QR scanning shows this card as revoked. Reactivate to restore access and printing.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmAction("reactivate")}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Reactivate Card
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Card Type
                </label>
                <select
                  value={activeCard.cardType}
                  onChange={(e) => {
                    const nextType = e.target.value as DigitalCardData["cardType"];
                    updateActive({
                      cardType: nextType,
                      designation:
                        nextType === "plumber_privilege"
                          ? "Registered Plumber"
                          : "Sales Executive",
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white outline-none focus:border-[#7B131E]"
                >
                  <option value="plumber_privilege">
                    Plumber Privilege Card (Not Employee)
                  </option>
                  <option value="employee_id">Employee ID Card (Staff)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Unique ID (Backend Generated)
                </label>
                <input
                  value={activeCard.cardCode}
                  onChange={(e) => updateActive({ cardCode: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono outline-none focus:border-[#7B131E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  value={activeCard.fullName}
                  onChange={(e) => updateActive({ fullName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#7B131E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Designation
                </label>
                <input
                  value={activeCard.designation}
                  onChange={(e) => updateActive({ designation: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#7B131E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Date of Birth (Hidden on Public QR)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={toDateInputValue(activeCard.dateOfBirth)}
                    onChange={(e) =>
                      updateActive({
                        dateOfBirth: e.target.value
                          ? formatDateInputToCard(e.target.value)
                          : "N/A",
                      })
                    }
                    className="flex-1 min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white outline-none focus:border-[#7B131E]"
                  />
                  <button
                    type="button"
                    onClick={() => updateActive({ dateOfBirth: "N/A" })}
                    className={cn(
                      "rounded-xl border px-2.5 py-2 text-xs font-semibold shrink-0 transition-colors",
                      !toDateInputValue(activeCard.dateOfBirth)
                        ? "bg-[#FDF2F3] text-[#7B131E] border-rose-200"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    )}
                  >
                    N/A
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Blood Group (Hidden on Public QR)
                </label>
                <select
                  value={activeCard.bloodGroup}
                  onChange={(e) => updateActive({ bloodGroup: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white outline-none focus:border-[#7B131E]"
                >
                  {["N/A", "O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map(
                    (bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Issued On
                </label>
                <input
                  value={activeCard.issuedOn}
                  onChange={(e) => updateActive({ issuedOn: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#7B131E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Valid Till
                </label>
                <input
                  value={activeCard.validTill}
                  onChange={(e) => updateActive({ validTill: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#7B131E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Upload / Replace Portrait Photo (Cloudinary Live)
              </label>
              <div className="flex items-center gap-2">
                <label className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 py-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  Choose Portrait Image (JPG / PNG)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {activeCard.photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setPreviewPhotoOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3.5 py-2.5 text-xs font-semibold text-indigo-700 shrink-0"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </button>
                )}
              </div>
            </div>
            <ImagePreviewModal
              src={previewPhotoOpen ? (activeCard.photoDataUrl ?? null) : null}
              title={`Portrait Photo · ${activeCard.fullName}`}
              onClose={() => setPreviewPhotoOpen(false)}
            />

            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  QR Encodes ONLY Verification URL (Zero Private PII):
                </span>
                <button
                  type="button"
                  onClick={handleCopyVerifyUrl}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy URL
                    </>
                  )}
                </button>
              </div>
              <div className="font-mono font-semibold text-slate-900 break-all">
                {getCardVerificationUrl(activeCard)}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveAndSync}
                className="rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Syncing..." : "Save & Sync Card"}
              </button>
              <button
                type="button"
                disabled={saving || !isCardActive}
                onClick={() => setConfirmAction("regenerate_qr")}
                className="rounded-xl border border-slate-200 hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate QR Token
              </button>
              {activeCard.status !== "awaiting_issuance" && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    setConfirmAction(
                      activeCard.status === "revoked" ? "reactivate" : "revoke"
                    )
                  }
                  className={cn(
                    "rounded-xl border px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60",
                    activeCard.status === "revoked"
                      ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                      : "border-red-200 text-red-700 hover:bg-red-50"
                  )}
                >
                  {activeCard.status === "revoked" ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Reactivate Card
                    </>
                  ) : (
                    <>
                      <Ban className="h-3.5 w-3.5" />
                      Revoke Card
                    </>
                  )}
                </button>
              )}
            </div>
          </Card>

          {/* Right: Real-Time 3D Flippable CR80 Preview + Real PDF/PNG Exports */}
          <Card className="lg:col-span-6 p-6 flex flex-col items-center">
            <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSide((s) => (s === "front" ? "back" : "front"))
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-3.5 py-1.5 text-xs font-semibold"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Flip to {side === "front" ? "Back" : "Front"}
                </button>
                <span className="text-xs font-semibold text-slate-500">
                  54 × 85.6 mm (CR80 Vertical)
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.max(0.8, Number((z - 0.1).toFixed(1))))
                  }
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs font-mono text-slate-600 w-10 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.min(1.15, Number((z + 0.1).toFixed(1))))
                  }
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="min-h-[445px] flex items-start justify-center">
              <VerticalWarbaCard card={activeCard} side={side} scale={zoom} />
            </div>

            {/* Genuine Print & Export Controls */}
            <div className="w-full mt-5 pt-4 border-t border-slate-100 space-y-3">
              {!isCardActive && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-medium text-amber-800">
                  {activeCard.status === "awaiting_issuance"
                    ? "Approve this plumber account first to unlock official CR80 PDF & 300 DPI PNG card printing."
                    : "Reactivate this card first to unlock CR80 PDF & 300 DPI PNG printing."}
                </div>
              )}

              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBleed}
                  onChange={(e) => setIncludeBleed(e.target.checked)}
                  className="accent-[#7B131E]"
                />
                Include 3 mm professional print bleed (60 × 91.6 mm)
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  disabled={!isCardActive}
                  onClick={() => handleExportPdf("combined")}
                  className="rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white py-2 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  CR80 PDF
                </button>
                <button
                  type="button"
                  disabled={!isCardActive}
                  onClick={() => handleExportPdf("a4")}
                  className="rounded-xl border border-slate-200 hover:bg-slate-50 py-2 px-3 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Printer className="h-3.5 w-3.5" />
                  A4 Sheet
                </button>
                <button
                  type="button"
                  disabled={!isCardActive}
                  onClick={() => handleExportPdf(side)}
                  className="rounded-xl border border-slate-200 hover:bg-slate-50 py-2 px-3 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  {side === "front" ? "Front PDF" : "Back PDF"}
                </button>
                <button
                  type="button"
                  disabled={!isCardActive}
                  onClick={handleExportPng}
                  className="rounded-xl border border-slate-200 hover:bg-slate-50 py-2 px-3 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <ImageDown className="h-3.5 w-3.5" />
                  300 DPI PNG
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}

      <ConfirmModal
        open={confirmAction !== null && activeCard !== null}
        title={
          confirmAction === "approve"
            ? "Approve Plumber & Issue Card?"
            : confirmAction === "revoke"
              ? "Revoke Digital ID Card?"
              : confirmAction === "reactivate"
                ? "Reactivate Digital ID Card?"
                : "Regenerate QR Verification Token?"
        }
        description={
          confirmAction === "approve"
            ? `This will approve ${activeCard?.fullName ?? "this plumber"} in Firestore, issue Privilege Card ${activeCard?.cardCode ?? ""} with 10-year validity, and enable live QR verification & printing.`
            : confirmAction === "revoke"
              ? `Revoking ${activeCard?.cardCode ?? ""} will immediately mark this card as Revoked on public QR scans and disable card printing until reactivated.`
              : confirmAction === "reactivate"
                ? `Reactivating ${activeCard?.cardCode ?? ""} will immediately restore Verified status on public QR scans and unlock printing.`
                : `Generating a new QR token for ${activeCard?.cardCode ?? ""} will update the live verification URL. Any previously printed cards will need to be re-issued.`
        }
        confirmLabel={
          confirmAction === "approve"
            ? "Approve & Issue"
            : confirmAction === "revoke"
              ? "Revoke Card"
              : confirmAction === "reactivate"
                ? "Reactivate"
                : "Regenerate Token"
        }
        tone={
          confirmAction === "revoke"
            ? "danger"
            : confirmAction === "regenerate_qr"
              ? "warning"
              : "success"
        }
        loading={saving}
        onConfirm={handleConfirmModalAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
