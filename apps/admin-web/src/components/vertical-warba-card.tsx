"use client";

import React, { useEffect, useState } from "react";
import {
  Zap,
  LampCeiling,
  PaintRoller,
  Droplets,
  Database,
  Bath,
  Wrench,
  Hammer,
  Lock,
  Briefcase,
  Phone,
  Calendar,
  User,
  Droplet,
  ShieldCheck,
} from "lucide-react";
import {
  type DigitalCardData,
  generateQrDataUrl,
  getCardVerificationUrl,
} from "@/lib/card-export";
import { cn, getInitials } from "@/lib/utils";

const BACK_ITEMS = [
  { label: "Electrical", icon: Zap, red: true },
  { label: "Lighting", icon: LampCeiling, red: true },
  { label: "Paint, Putty, Tile gum", icon: PaintRoller, red: true },
  { label: "Plumbing", icon: Droplets, red: false },
  { label: "Water tank", icon: Database, red: false },
  { label: "Sanitary", icon: Bath, red: false },
  { label: "CP fittings", icon: Wrench, red: false },
  { label: "Hardware", icon: Hammer, red: false },
  { label: "Locks", icon: Lock, red: false },
  { label: "Tools", icon: Briefcase, red: false },
  { label: "Hand tools", icon: Wrench, red: false },
];

function CardHeaderWave({ address }: { address: string }) {
  return (
    <div className="relative h-[88px] overflow-hidden bg-gradient-to-br from-[#52050B] via-[#120A0C] to-[#230609] px-4 pt-3.5 text-white">
      <div className="relative z-10 flex items-center justify-center gap-2.5">
        <div className="h-10 w-10 rounded-full bg-[#E10615] flex items-center justify-center shrink-0 shadow-md">
          <svg viewBox="0 0 120 120" className="w-8 h-8">
            <circle cx="60" cy="60" r="54" fill="#E10615" />
            <path d="M60 14L102 55V80L60 39L18 80V55L60 14Z" fill="#FFFFFF" />
            <path d="M60 47L94 80V110H26V80L60 47Z" fill="#E10615" />
            <path d="M60 61L98 98V105L60 68L22 105V98L60 61Z" fill="#FFFFFF" />
          </svg>
        </div>
        <div className="leading-none text-left">
          <div className="text-[18px] font-black tracking-wide">WARBA</div>
          <div className="text-[14px] font-light tracking-[0.14em] text-slate-200 mt-0.5">
            TRADERS
          </div>
          <div className="text-[9px] text-slate-300 mt-1">{address}</div>
        </div>
      </div>
      {/* Sweeping curved red & white wave */}
      <svg
        viewBox="0 0 320 40"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-6"
      >
        <path
          d="M0,14 Q110,38 320,6 L320,40 L0,40 Z"
          fill="#E10615"
        />
        <path
          d="M0,22 Q115,44 320,16 L320,40 L0,40 Z"
          fill="#FFFFFF"
        />
      </svg>
    </div>
  );
}

export function VerticalWarbaCard({
  card,
  side = "front",
  scale = 1,
}: {
  card: DigitalCardData;
  side: "front" | "back";
  scale?: number;
}) {
  const [qrUrl, setQrUrl] = useState<string>("");
  const isPlumber = card.cardType === "plumber_privilege";
  const address = card.branchAddress || "Muttanchery Road, Pullaloor, Calicut";
  const phones = card.contactPhones || "8089983111 | 8714053111";

  useEffect(() => {
    let active = true;
    generateQrDataUrl(getCardVerificationUrl(card), 200).then((data) => {
      if (active) setQrUrl(data);
    });
    return () => {
      active = false;
    };
  }, [card]);

  return (
    <div
      style={{
        transform: `scale(${scale})`,
        transformOrigin: "top center",
        perspective: "1200px",
      }}
      className="w-[270px] h-[428px] select-none"
    >
      <div
        className="relative w-full h-full transition-transform duration-500"
        style={{
          transformStyle: "preserve-3d",
          transform: side === "back" ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        {/* FRONT SIDE (True Vertical CR80 54mm × 85.6mm ratio) */}
        <div
          className="absolute inset-0 rounded-[22px] bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col justify-between"
          style={{ backfaceVisibility: "hidden" }}
        >
          <div>
            <CardHeaderWave address={address} />

            {/* Portrait Photo with Crimson Ring + Trade Badge */}
            <div className="-mt-3 flex flex-col items-center px-4">
              <div className="relative">
                <div className="h-[102px] w-[102px] rounded-full border-[3.5px] border-[#CC0012] bg-slate-100 overflow-hidden flex items-center justify-center shadow-md">
                  {card.photoDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={card.photoDataUrl}
                      alt={card.fullName}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <span className="text-2xl font-black text-[#7B131E]">
                      {getInitials(card.fullName)}
                    </span>
                  )}
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 h-8 w-8 rounded-full bg-[#CC0012] border-2 border-white text-white flex items-center justify-center shadow">
                  {isPlumber ? (
                    <Wrench className="h-4 w-4" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                </div>
              </div>

              <h3 className="mt-2.5 text-[19px] font-black text-slate-900 leading-tight text-center line-clamp-1">
                {card.fullName}
              </h3>
              <p className="text-[12px] font-semibold text-slate-600 text-center line-clamp-1">
                {card.designation}
              </p>

              <div
                className={cn(
                  "mt-2 w-[82%] rounded-full py-1.5 text-center text-[12px] font-extrabold text-white shadow-sm",
                  isPlumber
                    ? "bg-gradient-to-r from-[#D4000F] to-[#A8000C]"
                    : "bg-gradient-to-r from-slate-900 to-slate-700"
                )}
              >
                {isPlumber ? "Privilege Card" : "Employee ID Card"}
              </div>
            </div>

            {/* Metadata + Real QR Code */}
            <div className="mt-3.5 px-4 grid grid-cols-12 gap-2 items-center">
              <div className="col-span-7 space-y-2 text-left">
                <div className="flex items-start gap-2">
                  <div className="h-5 w-5 rounded bg-[#CC0012] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <User className="h-3 w-3" />
                  </div>
                  <div className="leading-tight">
                    <div className="text-[9px] text-slate-500">
                      {isPlumber ? "Member ID" : "Employee ID"}
                    </div>
                    <div className="text-[11px] font-extrabold font-mono text-slate-900">
                      {card.cardCode}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <div className="h-5 w-5 rounded bg-rose-50 text-[#CC0012] flex items-center justify-center shrink-0 mt-0.5">
                    <Calendar className="h-3 w-3" />
                  </div>
                  <div className="leading-tight">
                    <div className="text-[9px] text-slate-500">Date of Birth</div>
                    <div className="text-[10.5px] font-bold text-slate-900">
                      {card.dateOfBirth}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <div className="h-5 w-5 rounded bg-rose-50 text-[#CC0012] flex items-center justify-center shrink-0 mt-0.5">
                    <Droplet className="h-3 w-3" />
                  </div>
                  <div className="leading-tight">
                    <div className="text-[9px] text-slate-500">Blood Group</div>
                    <span className="inline-block mt-0.5 rounded-full border border-[#CC0012] px-2 py-0 text-[10px] font-extrabold text-[#CC0012]">
                      {card.bloodGroup}
                    </span>
                  </div>
                </div>
              </div>

              <div className="col-span-5 flex flex-col items-center">
                <div className="p-1.5 rounded-xl border-2 border-[#CC0012]/70 bg-white shadow-xs">
                  {qrUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={qrUrl}
                      alt="Verification QR Code"
                      className="h-[74px] w-[74px] block"
                    />
                  ) : (
                    <div className="h-[74px] w-[74px] bg-slate-100 rounded" />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Validity Footer + Red Accent Wave */}
          <div>
            <div className="px-4 pb-2 pt-1.5 border-t border-slate-100 grid grid-cols-2 text-[9.5px] gap-1">
              <div className="min-w-0">
                <div className="text-slate-500">Issued On</div>
                <div className="font-extrabold text-slate-900 truncate">{card.issuedOn}</div>
              </div>
              <div className="border-l border-slate-200 pl-2.5 min-w-0">
                <div className="text-slate-500">Valid Till</div>
                <div className="font-extrabold text-slate-900 truncate">{card.validTill}</div>
              </div>
            </div>
            <div className="h-2.5 bg-gradient-to-r from-[#120A0C] via-[#CC0012] to-[#E10615]" />
          </div>

          {card.status !== "active" && (
            <div className="pointer-events-none absolute top-[94px] right-3 z-20">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider shadow-sm border",
                  card.status === "awaiting_issuance"
                    ? "bg-amber-50 text-amber-800 border-amber-300"
                    : "bg-rose-50 text-rose-800 border-rose-300"
                )}
              >
                {card.status === "awaiting_issuance" ? "Pending Approval" : "Revoked"}
              </span>
            </div>
          )}
        </div>

        {/* BACK SIDE (Exact 11 Product Range Tiles + Contact Wave) */}
        <div
          className="absolute inset-0 rounded-[22px] bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col justify-between"
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
        >
          <div>
            <CardHeaderWave address={address} />
            <div className="px-3.5 pt-1">
              <div className="mx-auto w-[72%] rounded-full bg-[#CC0012] py-1 text-center text-[11px] font-extrabold text-white shadow-xs">
                Our Product Range
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                {BACK_ITEMS.slice(0, 9).map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="rounded-xl border border-slate-200/90 bg-slate-50/70 px-1 py-2 flex flex-col items-center text-center"
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 mb-1",
                          item.red ? "text-[#CC0012]" : "text-slate-900"
                        )}
                      />
                      <span className="text-[8.5px] font-bold text-slate-800 leading-tight">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-1.5 flex justify-center gap-1.5">
                {BACK_ITEMS.slice(9).map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="w-[32%] rounded-xl border border-slate-200/90 bg-slate-50/70 px-1 py-2 flex flex-col items-center text-center"
                    >
                      <Icon className="h-4 w-4 mb-1 text-slate-900" />
                      <span className="text-[8.5px] font-bold text-slate-800 leading-tight">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="relative bg-gradient-to-r from-[#14090B] via-[#3A070D] to-[#14090B] text-white py-3 px-4 flex items-center justify-center gap-2 border-t-[3px] border-[#E10615]">
            <span className="h-5 w-5 rounded-full bg-[#E10615] flex items-center justify-center shrink-0">
              <Phone className="h-3 w-3 text-white" />
            </span>
            <span className="text-[11px] font-extrabold tracking-wide font-mono">
              {phones}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
