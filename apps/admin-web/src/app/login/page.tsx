"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  FileScan,
  QrCode,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  LockKeyhole,
} from "lucide-react";
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";
import { WarbaLogo } from "@/components/warba-logo";
import { OFFICIAL_STORE } from "@/lib/dev-fixtures";
import { getFirebaseClient } from "@/lib/firebase";

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("admin@warbatraders.com");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);

    const { auth } = getFirebaseClient();
    if (!auth) {
      setErrorMsg("Firebase Authentication is not configured.");
      setLoading(false);
      return;
    }

    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        identifier.trim(),
        password
      );
      const tokenResult = await cred.user.getIdTokenResult(true);
      if (tokenResult.claims.adminRole !== "super_admin") {
        await signOut(auth);
        setErrorMsg(
          "Access denied: this account does not have Super Admin permissions."
        );
        setLoading(false);
        return;
      }
      router.push("/dashboard");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign-in failed.";
      setErrorMsg(
        msg.includes("invalid-credential") || msg.includes("wrong-password")
          ? "Invalid email or password. Please check your Super Admin credentials."
          : msg
      );
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const { auth } = getFirebaseClient();
    if (!auth || !identifier.includes("@")) {
      setErrorMsg("Enter your Super Admin email address first.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, identifier.trim());
      setInfoMsg(`Password reset email sent to ${identifier.trim()}.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not send reset email."
      );
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F6F8FB]">
      {/* Left Brand Showcase Panel */}
      <div className="lg:col-span-5 warba-maroon-gradient text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 2px 2px, rgba(255,255,255,0.6) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="relative z-10">
          <WarbaLogo
            size={44}
            showText
            inverted
            subtitle="ENTERPRISE SUPER ADMIN"
          />

          <div className="mt-14">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
              Unified Operations Console
            </span>
            <h1 className="mt-4 text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
              Manage retail, loyalty &amp; verified staff from one console.
            </h1>
            <p className="mt-4 text-sm text-rose-100/85 leading-relaxed max-w-md">
              Oversee customer &amp; plumber accounts, product catalogue, OCR
              purchase bill verification, manual cash redemptions, and digital
              employee ID verification for {OFFICIAL_STORE.address}.
            </p>
          </div>

          <div className="mt-10 space-y-3.5 max-w-md">
            <div className="rounded-2xl bg-white/10 border border-white/10 p-4 backdrop-blur-xs flex items-start gap-3.5">
              <div className="rounded-xl bg-amber-400/20 p-2 text-amber-300 shrink-0">
                <FileScan className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">
                  OCR Invoice &amp; Duplicate Guard
                </h3>
                <p className="text-xs text-rose-100/80 mt-0.5">
                  Cross-verify uploaded customer bills against original billing
                  records with authoritative 1% loyalty calculation.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 border border-white/10 p-4 backdrop-blur-xs flex items-start gap-3.5">
              <div className="rounded-xl bg-amber-400/20 p-2 text-amber-300 shrink-0">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">
                  Digital Employee ID &amp; QR Verification
                </h3>
                <p className="text-xs text-rose-100/80 mt-0.5">
                  Issue CR80 print-ready corporate ID cards with instant public
                  QR authenticity verification.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/15 text-xs text-rose-100/75 flex flex-wrap gap-x-5 gap-y-1">
          <span>{OFFICIAL_STORE.address}</span>
          <span className="font-mono">GSTIN: {OFFICIAL_STORE.gstin}</span>
          <span>{OFFICIAL_STORE.primaryPhone}</span>
        </div>
      </div>

      {/* Right Sign-in Card */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 lg:p-12 warba-lattice">
        <div className="w-full max-w-md warba-card rounded-3xl bg-white p-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF2F3] text-[#7B131E] px-3 py-1 text-xs font-semibold">
            <LockKeyhole className="h-3.5 w-3.5" />
            Authorized Personnel Only
          </div>

          <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Sign in to Super Admin
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Enter your administrator credentials to access the WARBA TRADERS
            management portal.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            {errorMsg && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {errorMsg}
              </div>
            )}
            {infoMsg && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                {infoMsg}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Admin Email or Mobile
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#7B131E] focus:ring-2 focus:ring-[#7B131E]/15 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Password
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-xs font-semibold text-[#7B131E] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#7B131E] focus:ring-2 focus:ring-[#7B131E]/15 pl-10 pr-10 py-2.5 text-sm text-slate-900 outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="rounded border-slate-300 accent-[#7B131E]"
                />
                Keep this workstation signed in
              </label>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" /> 2FA Enabled
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#7B131E] hover:bg-[#961926] disabled:opacity-70 text-white py-3 text-sm font-semibold shadow-md shadow-rose-950/15 inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
            >
              {loading ? "Authenticating..." : "Sign In to Super Admin"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>All sessions are logged in Audit Trail</span>
            <span className="font-mono">Live · warba-traders</span>
          </div>
        </div>
      </div>
    </div>
  );
}
