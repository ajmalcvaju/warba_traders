"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  FileDown,
  IdCard,
  RotateCw,
  Upload,
  X,
  ArrowLeft,
} from "lucide-react";
import { Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import { ImagePreviewModal } from "@/components/ui/image-preview-modal";
import { SuccessModal } from "@/components/ui/success-modal";
import { VerticalWarbaCard } from "@/components/vertical-warba-card";
import {
  type DigitalCardData,
  downloadCardPdf,
  getCardVerificationUrl,
} from "@/lib/card-export";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import {
  createLiveEmployee,
  fetchLiveBusinessSettings,
  subscribeLiveEmployees,
  syncDigitalCardToFirestore,
  type LiveBusinessSettings,
} from "@/lib/firestore-live";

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

export default function AddEmployeePage() {
  const [settings, setSettings] = useState<LiveBusinessSettings | null>(null);
  const [fullName, setFullName] = useState("");
  const [code, setCode] = useState("WT-EMP-0001");
  const [codeEditedManually, setCodeEditedManually] = useState(false);
  const [phone, setPhone] = useState("");
  const [designation, setDesignation] = useState("");
  const [department, setDepartment] = useState("Sales");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [bloodGroup, setBloodGroup] = useState("N/A");
  const [issuedOn, setIssuedOn] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [previewPhotoOpen, setPreviewPhotoOpen] = useState(false);

  const [side, setSide] = useState<"front" | "back">("front");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedCard, setSavedCard] = useState<DigitalCardData | null>(null);
  const [successPopup, setSuccessPopup] = useState<{
    title: string;
    description: string;
  } | null>(null);

  useEffect(() => {
    const now = new Date();
    const valid3 = new Date(
      now.getFullYear() + 3,
      now.getMonth(),
      now.getDate()
    );
    setIssuedOn(formatDateEnGb(now));
    setValidUntil(formatDateEnGb(valid3));

    fetchLiveBusinessSettings().then((s) => setSettings(s));
    const unsub = subscribeLiveEmployees((rows) => {
      if (codeEditedManually) return;
      let maxNum = 0;
      for (const r of rows) {
        const m = (r.code || "").match(/WT-EMP-(\d+)/i);
        if (m) {
          const n = Number.parseInt(m[1], 10);
          if (n > maxNum) maxNum = n;
        }
      }
      const next = String(Math.max(rows.length, maxNum) + 1).padStart(4, "0");
      setCode(`WT-EMP-${next}`);
    });
    return () => unsub();
  }, [codeEditedManually]);

  const previewCard = useMemo<DigitalCardData>(() => {
    const cleanCode = code.trim().toUpperCase() || "WT-EMP-0001";
    return {
      token: cleanCode,
      cardType: "employee_id",
      cardCode: cleanCode,
      fullName: fullName.trim() || "Employee Name",
      designation: designation.trim() || "Staff Member",
      department,
      dateOfBirth: dateOfBirth.trim()
        ? formatDateInputToCard(toDateInputValue(dateOfBirth)) || dateOfBirth.trim()
        : "N/A",
      bloodGroup: bloodGroup || "N/A",
      issuedOn: issuedOn || "Today",
      validTill: validUntil || "3 yrs from issue",
      status: "active",
      mobile: phone.trim() || undefined,
      photoDataUrl: photoUrl || undefined,
      branchAddress:
        settings?.idCardAddress || "Muttanchery Road, Pullaloor, Calicut",
      contactPhones: settings?.idCardPhones || "8089983111 | 8714053111",
      verifyBaseUrl: settings?.verifyBaseUrl || undefined,
    };
  }, [
    code,
    fullName,
    designation,
    department,
    dateOfBirth,
    bloodGroup,
    issuedOn,
    validUntil,
    phone,
    photoUrl,
    settings,
  ]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploadingPhoto(true);
    try {
      const uploaded = await uploadImageToCloudinary(
        file,
        "warba_traders/id_cards",
        "c_fill,g_face,w_400,h_480,f_auto,q_auto"
      );
      setPhotoUrl(uploaded.optimizedUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Photo upload failed: ${err.message}`
          : "Photo upload failed. Please try again."
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveEmployee = async () => {
    setErrorMsg(null);
    const cleanName = fullName.trim();
    const cleanCode = code.trim().toUpperCase();
    const cleanDesignation = designation.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) {
      setErrorMsg("Please enter the employee's full name.");
      return;
    }
    if (!cleanCode) {
      setErrorMsg("Please enter an Employee Code (e.g. WT-EMP-0001).");
      return;
    }
    if (!cleanDesignation) {
      setErrorMsg("Please enter the employee's designation.");
      return;
    }
    if (!cleanPhone) {
      setErrorMsg("Please enter the employee's mobile number.");
      return;
    }

    const formattedDob = dateOfBirth.trim()
      ? toDateInputValue(dateOfBirth)
        ? formatDateInputToCard(toDateInputValue(dateOfBirth))
        : dateOfBirth.trim()
      : "N/A";

    setSaving(true);
    const createRes = await createLiveEmployee({
      code: cleanCode,
      fullName: cleanName,
      designation: cleanDesignation,
      department,
      phone: cleanPhone,
      bloodGroup,
      dateOfBirth: formattedDob,
      photoUrl: photoUrl || undefined,
      issuedOn: issuedOn.trim() || undefined,
      validTill: validUntil.trim() || undefined,
      status: "Active",
    });

    if (!createRes.ok) {
      setSaving(false);
      setErrorMsg(createRes.error || "Failed to save employee to Firestore.");
      return;
    }

    const syncRes = await syncDigitalCardToFirestore({
      token: cleanCode,
      cardType: "employee_id",
      cardCode: cleanCode,
      fullName: cleanName,
      designation: cleanDesignation,
      department,
      branchAddress: previewCard.branchAddress,
      validTill: previewCard.validTill,
      status: "active",
      photoUrl: photoUrl || undefined,
      dateOfBirth: formattedDob,
      bloodGroup,
      sourceEmployeeId: createRes.id,
    });

    setSaving(false);
    if (!syncRes.ok) {
      setErrorMsg(
        `Employee saved, but QR verification sync warning: ${syncRes.error || "Unknown error"}`
      );
    }
    setSavedCard(previewCard);
    setSuccessPopup({
      title: "Employee Added Successfully",
      description: `${cleanName} (${cleanCode}) has been saved to Firestore and their Digital ID Card & QR verification link are now active.`,
    });
  };

  const handleResetForAnother = () => {
    setFullName("");
    setPhone("");
    setDesignation("");
    setDateOfBirth("");
    setBloodGroup("N/A");
    setPhotoUrl("");
    setCodeEditedManually(false);
    setSavedCard(null);
    setErrorMsg(null);
  };

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Add Employee & Issue Corporate ID Card"
        description="Register a WARBA TRADERS staff member in live Firestore and generate their verifiable CR80 Employee ID Card (strictly isolated from Plumber Privilege Cards)."
        actions={
          <Link
            href="/staff/employees"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Employees
          </Link>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-800 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Live Employee Form */}
        <Card className="lg:col-span-6 p-6 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Employee Profile &amp; Public QR Privacy
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Creating an employee saves them to live Firestore and activates their scannable QR ID without granting admin login access.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Mohammed Ameen"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Employee Code *
              </label>
              <input
                value={code}
                onChange={(e) => {
                  setCodeEditedManually(true);
                  setCode(e.target.value.toUpperCase());
                }}
                placeholder="WT-EMP-0001"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mobile Number *
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Designation *
              </label>
              <input
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Sales Executive"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 bg-white outline-none focus:border-[#7B131E]"
              >
                <option>Sales</option>
                <option>Accounts</option>
                <option>Logistics</option>
                <option>Showroom Operations</option>
                <option>Management</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date of Birth (Hidden on Public QR)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={toDateInputValue(dateOfBirth)}
                  onChange={(e) =>
                    setDateOfBirth(
                      e.target.value ? formatDateInputToCard(e.target.value) : ""
                    )
                  }
                  className="flex-1 min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 bg-white outline-none focus:border-[#7B131E]"
                />
                <button
                  type="button"
                  onClick={() => setDateOfBirth("")}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-semibold shrink-0 transition-colors ${
                    !toDateInputValue(dateOfBirth)
                      ? "bg-[#FDF2F3] text-[#7B131E] border-rose-200"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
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
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 bg-white outline-none focus:border-[#7B131E]"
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
                value={issuedOn}
                onChange={(e) => setIssuedOn(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Card Valid Until
              </label>
              <input
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>
          </div>

          {/* Portrait Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Employee Portrait Photo (Cloudinary Live)
            </label>
            <div className="flex items-center gap-2">
              <label className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 py-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                {uploadingPhoto
                  ? "Uploading portrait..."
                  : photoUrl
                    ? "Replace Portrait Photo"
                    : "Choose Portrait Photo (JPG / PNG)"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingPhoto}
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
              {photoUrl && (
                <>
                  <button
                    type="button"
                    onClick={() => setPreviewPhotoOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-2.5 text-xs font-semibold text-indigo-700 shrink-0"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoUrl("")}
                    aria-label="Remove portrait photo"
                    className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 p-2.5 text-rose-700 shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          <ImagePreviewModal
            src={previewPhotoOpen ? photoUrl || null : null}
            title={`Employee Portrait · ${fullName || code}`}
            onClose={() => setPreviewPhotoOpen(false)}
          />

          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-2">
            <div className="text-xs font-bold text-slate-800">
              Public QR Verification Privacy
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Show Photo, Name, ID, Role &amp; Active Status</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Hide Home Address, DOB, Personal Mobile &amp; Blood Group</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            </div>
          </div>

          {!savedCard ? (
            <button
              type="button"
              disabled={saving || uploadingPhoto}
              onClick={handleSaveEmployee}
              className="w-full rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white py-3 text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              <IdCard className="h-4 w-4" />
              {saving
                ? "Saving Employee & Syncing QR..."
                : "Save Employee & Generate Live QR ID"}
            </button>
          ) : (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Saved {savedCard.fullName} ({savedCard.cardCode}) &amp; activated live QR verification!
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => downloadCardPdf(savedCard, "combined", false)}
                  className="rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Download CR80 PDF
                </button>
                <Link
                  href="/staff/id-cards"
                  className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800"
                >
                  Open in ID Card Studio
                </Link>
                <button
                  type="button"
                  onClick={handleResetForAnother}
                  className="rounded-xl border border-emerald-300 bg-white hover:bg-emerald-100/60 px-3.5 py-2 text-xs font-semibold text-emerald-800"
                >
                  Add Another Employee
                </button>
              </div>
            </div>
          )}
        </Card>

        {/* Right: Real Live CR80 Employee ID Card Preview (Front & Back) */}
        <Card className="lg:col-span-6 p-6 flex flex-col items-center">
          <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Live Corporate ID Card Preview
              </h2>
              <p className="text-xs text-slate-500">
                Official 54 × 85.6 mm Vertical CR80 Template (Front &amp; Back)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSide((s) => (s === "front" ? "back" : "front"))
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-3 py-1.5 text-xs font-semibold"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Flip to {side === "front" ? "Back" : "Front"}
              </button>
              <a
                href={getCardVerificationUrl(previewCard)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7B131E] hover:underline"
              >
                Test Public QR <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="min-h-[445px] flex items-start justify-center">
            <VerticalWarbaCard card={previewCard} side={side} scale={1} />
          </div>

          <div className="w-full mt-5 pt-4 border-t border-slate-100 text-center">
            <div className="text-[11px] text-slate-500">
              Live QR Verification URL
            </div>
            <div className="font-mono text-xs font-semibold text-slate-800 break-all mt-0.5">
              {getCardVerificationUrl(previewCard)}
            </div>
          </div>
        </Card>
      </div>

      <SuccessModal
        open={successPopup !== null}
        title={successPopup?.title ?? "Done Successfully"}
        description={successPopup?.description ?? ""}
        onClose={() => setSuccessPopup(null)}
      />
    </div>
  );
}
