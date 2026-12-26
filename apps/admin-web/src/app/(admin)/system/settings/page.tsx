"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Gift, Save } from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import { SuccessModal } from "@/components/ui/success-modal";
import { OFFICIAL_STORE } from "@/lib/dev-fixtures";
import {
  fetchLiveBusinessSettings,
  saveLiveBusinessSettings,
  type WelcomeBonusHistoryEntry,
} from "@/lib/firestore-live";

export default function SettingsPage() {
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [storeName, setStoreName] = useState<string>(OFFICIAL_STORE.name);
  const [storeAddress, setStoreAddress] = useState<string>(OFFICIAL_STORE.address);
  const [idCardAddress, setIdCardAddress] = useState<string>(OFFICIAL_STORE.address);
  const [gstin, setGstin] = useState<string>(OFFICIAL_STORE.gstin);
  const [verifyBaseUrl, setVerifyBaseUrl] = useState<string>(
    process.env.NEXT_PUBLIC_VERIFY_BASE_URL || "https://verify.warbatraders.in"
  );
  const [welcomeBonusEnabled, setWelcomeBonusEnabled] = useState<boolean>(false);
  const [welcomeBonusRupees, setWelcomeBonusRupees] = useState<string>("100");
  const [welcomeBonusHistory, setWelcomeBonusHistory] = useState<
    WelcomeBonusHistoryEntry[]
  >([]);
  const [initialWelcomeBonus, setInitialWelcomeBonus] = useState<{
    enabled: boolean;
    amount: number;
  }>({ enabled: false, amount: 100 });

  useEffect(() => {
    fetchLiveBusinessSettings().then((data) => {
      if (!data) return;
      if (data.storeName) setStoreName(data.storeName);
      if (data.storeAddress) setStoreAddress(data.storeAddress);
      if (data.idCardAddress) setIdCardAddress(data.idCardAddress);
      if (data.gstin) setGstin(data.gstin);
      if (data.verifyBaseUrl) setVerifyBaseUrl(data.verifyBaseUrl);
      const enabled = Boolean(data.plumberWelcomeBonusEnabled);
      const amount =
        typeof data.plumberWelcomeBonusRupees === "number" &&
        data.plumberWelcomeBonusRupees >= 0
          ? data.plumberWelcomeBonusRupees
          : 100;
      setWelcomeBonusEnabled(enabled);
      setWelcomeBonusRupees(String(amount));
      setInitialWelcomeBonus({ enabled, amount });
      if (Array.isArray(data.plumberWelcomeBonusHistory)) {
        setWelcomeBonusHistory(data.plumberWelcomeBonusHistory);
      }
    });
  }, []);

  const handleSave = async () => {
    setSaveError(null);
    setSaved(false);
    const parsedBonus = Math.max(0, Math.round(Number(welcomeBonusRupees || 0)));
    const nextHistory = [...welcomeBonusHistory];
    if (
      nextHistory.length === 0 ||
      initialWelcomeBonus.enabled !== welcomeBonusEnabled ||
      initialWelcomeBonus.amount !== parsedBonus
    ) {
      nextHistory.push({
        enabled: welcomeBonusEnabled,
        amountRupees: parsedBonus,
        changedAtMs: Date.now(),
      });
    }
    const res = await saveLiveBusinessSettings({
      storeName,
      storeAddress,
      idCardAddress,
      gstin,
      verifyBaseUrl: verifyBaseUrl.trim().replace(/\/$/, ""),
      plumberWelcomeBonusEnabled: welcomeBonusEnabled,
      plumberWelcomeBonusRupees: parsedBonus,
      plumberWelcomeBonusHistory: nextHistory,
    });
    if (res.ok) {
      setWelcomeBonusHistory(nextHistory);
      setInitialWelcomeBonus({ enabled: welcomeBonusEnabled, amount: parsedBonus });
      setSaved(true);
    } else {
      setSaveError(res.error ?? "Sign in as Super Admin to save live settings.");
    }
  };

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Store, Loyalty, ID Card & Verification Settings"
        description="Configure official WARBA TRADERS store details, ID card prefixes, WhatsApp routing, OCR validation, and public QR privacy."
        actions={
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-4 py-2 text-xs font-semibold shadow-sm"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </button>
        }
      />

      {saved && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          Settings saved directly to live Firestore (/businessSettings/main).
        </div>
      )}
      {saveError && (
        <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-800">
          {saveError}
        </div>
      )}

      {/* Standardized Brand Address Confirmation */}
      <div className="mb-5 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
        <div className="text-xs text-emerald-950">
          <strong>Official Store Address Standardized:</strong> Confirmed as{" "}
          <em>&ldquo;Muttanchery Road, Pullaloor, Calicut&rdquo;</em> across Visiting Card, Invoices, Digital ID Cards, and Public QR Verification (editable below).
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100">
            Business Profile, ID Card Branding &amp; WhatsApp
          </h2>

          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Registered Store Name
              </label>
              <input
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Store Address (Visiting Card / Invoices)
              </label>
              <input
                value={storeAddress}
                onChange={(e) => setStoreAddress(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                ID Card Header Address (Vertical CR80)
              </label>
              <input
                value={idCardAddress}
                onChange={(e) => setIdCardAddress(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  GSTIN
                </label>
                <input
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-[#7B131E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  ID Card Back Contact Footer
                </label>
                <input
                  defaultValue="8089983111 | 8714053111"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-[#7B131E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Plumber Member ID Prefix
                </label>
                <input
                  defaultValue="WT-PLB-"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-[#7B131E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Employee ID Prefix
                </label>
                <input
                  defaultValue="WT-EMP-"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-[#7B131E]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Public QR Verification Website URL (Live HTTPS Domain)
              </label>
              <input
                value={verifyBaseUrl}
                onChange={(e) => setVerifyBaseUrl(e.target.value)}
                placeholder="https://warba-traders-admin.vercel.app"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-[#7B131E]"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                All mobile &amp; printed QR codes automatically use this live URL. Deploy the Admin Web to Vercel (free) or point{" "}
                <span className="font-mono">verify.warbatraders.in</span> here so phone cameras open the live verification page.
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100">
            Loyalty, OCR &amp; QR Privacy Rules
          </h2>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Reward Rate
              </label>
              <input
                defaultValue="1% (₹100 = ₹1)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Min Cash Redemption
              </label>
              <input
                defaultValue="₹500.00"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>
          </div>

          {/* New Plumber Welcome Bonus Toggle */}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-gradient-to-br from-emerald-50/60 via-white to-white p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Gift className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-900">
                      New Plumber Welcome Bonus
                    </span>
                    <Badge variant={welcomeBonusEnabled ? "success" : "neutral"}>
                      {welcomeBonusEnabled ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Award loyalty points to newly registered <strong>Plumbers only</strong> (never Employees).
                    Only plumbers who register while this option is <strong>Enabled</strong> are eligible upon approval.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={welcomeBonusEnabled}
                onClick={() => setWelcomeBonusEnabled((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  welcomeBonusEnabled ? "bg-emerald-600" : "bg-slate-300"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    welcomeBonusEnabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <label className="text-xs font-semibold text-slate-700">
                Welcome Loyalty Points (₹)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={welcomeBonusRupees}
                  onChange={(e) => setWelcomeBonusRupees(e.target.value)}
                  disabled={!welcomeBonusEnabled}
                  className="w-28 rounded-xl border border-slate-200 bg-white disabled:bg-slate-100 disabled:text-slate-400 px-3 py-1.5 text-right font-mono text-xs font-bold text-emerald-700 outline-none focus:border-[#7B131E]"
                />
                <span className="text-[11px] font-semibold text-slate-500">pts</span>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-slate-50 border border-slate-200/70 p-4 space-y-3">
            {[
              "Require Manual Admin Verification for ESTIMATE Bills",
              "Enforce Canonical Invoice Key + Image Hash Duplicate Guard",
              "Manual Payout Mode Only (Cash at Store / UPI / Bank)",
              "Hide DOB, Blood Group, Mobile & Address on Public QR Page",
              "Use On-Device Google ML Kit OCR First (₹0 per scan)",
            ].map((rule) => (
              <div
                key={rule}
                className="flex items-center justify-between gap-2 text-xs text-slate-700"
              >
                <span>{rule}</span>
                <CheckCircle2 className="h-4 w-4 text-[#7B131E] shrink-0" />
              </div>
            ))}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Public QR Verification Website URL (Live HTTPS Domain)
              </label>
              <input
                value={verifyBaseUrl}
                onChange={(e) => setVerifyBaseUrl(e.target.value)}
                placeholder="https://warba-traders-admin.vercel.app"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-[#7B131E]"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                All mobile &amp; printed QR codes automatically use this live URL. Deploy the Admin Web to Vercel (free) or point{" "}
                <span className="font-mono">verify.warbatraders.in</span> here so phone cameras open the live verification page.
              </p>
            </div>
          </div>
        </Card>
      </div>

      <SuccessModal
        open={saved}
        title="Settings Updated Successfully"
        description="Business profile, ID card branding, and verification settings have been saved to live Firestore."
        onClose={() => setSaved(false)}
      />
    </div>
  );
}
