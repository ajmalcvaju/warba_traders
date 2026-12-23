import type { Metadata } from "next";
import React from "react";
import { CheckCircle2, ShieldAlert, ShieldCheck, UserX, Phone } from "lucide-react";
import { WarbaLogo } from "@/components/warba-logo";
import { Badge } from "@/components/ui/primitives";
import { DEV_EMPLOYEES, OFFICIAL_STORE } from "@/lib/dev-fixtures";
import { getInitials } from "@/lib/utils";

// Prevent search engine indexing of individual verification pages
export const metadata: Metadata = {
  title: "WARBA TRADERS — Official Digital Card Verification",
  robots: { index: false, follow: false },
};

const PUBLIC_DEV_CARDS = [
  {
    token: "WT-PLB-10234",
    cardType: "Plumber Privilege Card" as const,
    code: "WT-PLB-10234",
    fullName: "Ajmal M. S",
    designation: "Registered Plumber",
    department: "Authorized Trade Member (Not an Employee)",
    branch: "Muttanchery Road, Pullaloor, Calicut",
    validUntil: "31 Dec 2026",
    active: true,
  },
  ...DEV_EMPLOYEES.map((e) => ({
    token: e.qrToken,
    cardType: "Employee ID Card" as const,
    code: e.code,
    fullName: e.fullName,
    designation: e.designation,
    department: e.department,
    branch: e.branch,
    validUntil: e.validUntil,
    active: e.cardStatus === "QR Active" && e.employmentStatus === "Active",
  })),
];

async function fetchLivePublicCard(token: string) {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) return null;
  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/publicStaffVerifications/${encodeURIComponent(token)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      fields?: Record<string, { stringValue?: string }>;
    };
    const f = json.fields;
    if (!f) return null;
    const status = f.status?.stringValue ?? "revoked";
    const cardTypeRaw = f.cardType?.stringValue ?? "employee_id";
    return {
      token,
      cardType:
        cardTypeRaw === "plumber_privilege"
          ? ("Plumber Privilege Card" as const)
          : ("Employee ID Card" as const),
      code: f.cardCode?.stringValue ?? token,
      fullName: f.fullName?.stringValue ?? "WARBA Member",
      designation: f.designation?.stringValue ?? "",
      department:
        f.department?.stringValue ||
        (cardTypeRaw === "plumber_privilege"
          ? "Authorized Trade Member (Not an Employee)"
          : "Operations"),
      branch: f.branch?.stringValue || "Muttanchery Road, Pullaloor, Calicut",
      validUntil: f.validUntil?.stringValue ?? "",
      active: status === "active",
    };
  } catch {
    return null;
  }
}

export default async function PublicStaffVerificationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const liveRecord = await fetchLivePublicCard(token);
  const record =
    liveRecord ??
    PUBLIC_DEV_CARDS.find(
      (c) => c.token.toLowerCase() === token.toLowerCase()
    );
  const isVerified = Boolean(record?.active);

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col">
      <header className="warba-maroon-gradient text-white px-5 py-4 shadow-md">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <WarbaLogo
            size={38}
            showText
            inverted
            subtitle="Official Digital Verification"
          />
          {isVerified ? (
            <ShieldCheck className="h-6 w-6 text-amber-300" />
          ) : (
            <ShieldAlert className="h-6 w-6 text-rose-200" />
          )}
        </div>
      </header>

      <main className="flex-1 px-4 py-6 max-w-md w-full mx-auto space-y-4">
        {isVerified && record ? (
          <>
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-extrabold tracking-wide text-emerald-900 uppercase">
                  Verified · {record.cardType}
                </div>
                <div className="text-xs text-emerald-800/85 mt-0.5">
                  Authentic digital identity issued by WARBA TRADERS
                </div>
              </div>
            </div>

            <div className="warba-card rounded-3xl bg-white p-6 text-center">
              <div className="mx-auto h-20 w-20 rounded-full border-2 border-[#CC0012] bg-[#FDF2F3] text-[#7B131E] font-extrabold text-2xl flex items-center justify-center">
                {getInitials(record.fullName)}
              </div>
              <div className="mt-3">
                <Badge
                  variant={
                    record.cardType === "Plumber Privilege Card"
                      ? "brand"
                      : "info"
                  }
                >
                  {record.cardType}
                </Badge>
              </div>
              <h1 className="mt-2.5 text-xl font-bold text-slate-900">
                {record.fullName}
              </h1>
              <div className="text-sm font-semibold text-[#7B131E] mt-0.5">
                {record.designation}
              </div>
              <div className="text-xs text-slate-500">{record.department}</div>

              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs text-left">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">
                    {record.cardType === "Plumber Privilege Card"
                      ? "Member ID"
                      : "Employee ID"}
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {record.code}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Branch</span>
                  <span className="font-bold text-slate-900">{record.branch}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Verification Status</span>
                  <Badge variant="success">Active</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Valid Until</span>
                  <span className="font-bold text-slate-900">
                    {record.validUntil}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-100/90 border border-slate-200/70 p-4 text-center">
              <div className="text-xs font-bold text-slate-800">
                Need to confirm with our store desk?
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {OFFICIAL_STORE.address}
              </div>
              <a
                href="tel:+918089983111"
                className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#7B131E]"
              >
                <Phone className="h-3.5 w-3.5" />
                8089983111 | 8714053111
              </a>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-red-700 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-extrabold tracking-wide text-red-900 uppercase">
                  ID Card Revoked, Expired, or Invalid
                </div>
                <div className="text-xs text-red-800/85 mt-0.5">
                  This digital card is no longer valid for WARBA TRADERS representation.
                </div>
              </div>
            </div>

            <div className="warba-card rounded-3xl bg-white p-6 text-center">
              <div className="mx-auto h-16 w-16 rounded-full bg-red-50 text-red-700 flex items-center justify-center">
                <UserX className="h-8 w-8" />
              </div>
              <h1 className="mt-4 text-lg font-bold text-slate-900">
                Verification Declined
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Card token <span className="font-mono font-semibold">{token}</span>{" "}
                is revoked, expired, or unrecognized.
              </p>
            </div>
          </>
        )}
      </main>

      <footer className="py-4 text-center text-[11px] text-slate-400 border-t border-slate-200/70 bg-white">
        Date of birth, blood group, mobile number &amp; home address are strictly hidden on public verification.
      </footer>
    </div>
  );
}
