"use client";

import QRCode from "qrcode";
import { jsPDF } from "jspdf";

export interface DigitalCardData {
  token: string;
  cardType: "plumber_privilege" | "employee_id";
  cardCode: string; // e.g. WT-PLB-000001 or WT-EMP-000001
  fullName: string;
  designation: string; // e.g. Registered Plumber or Sales Executive
  department?: string;
  dateOfBirth: string;
  bloodGroup: string;
  issuedOn: string;
  validTill: string;
  status: "active" | "expired" | "revoked" | "awaiting_issuance";
  mobile?: string;
  photoDataUrl?: string;
  branchAddress?: string;
  contactPhones?: string;
  verifyBaseUrl?: string;
}

const PRODUCT_RANGE_BACK = [
  "Electrical",
  "Lighting",
  "Paint, Putty, Tile gum",
  "Plumbing",
  "Water tank",
  "Sanitary",
  "CP fittings",
  "Hardware",
  "Locks",
  "Tools",
  "Hand tools",
];

export function getCardVerificationUrl(card: DigitalCardData): string {
  const base =
    card.verifyBaseUrl ||
    process.env.NEXT_PUBLIC_VERIFY_BASE_URL ||
    "https://verify.warbatraders.in";
  return `${base.replace(/\/$/, "")}/verify/${card.token}`;
}

export async function generateQrDataUrl(url: string, size = 256): Promise<string> {
  return QRCode.toDataURL(url, {
    width: size,
    margin: 1,
    color: { dark: "#111111", light: "#FFFFFF" },
    errorCorrectionLevel: "M",
  });
}

/**
 * Center-crops any photo URL / data URI into a perfectly circular transparent PNG
 * so both jsPDF and 300 DPI Canvas exports render a clean circular portrait with zero square corners.
 */
async function createCircularPhotoDataUrl(
  src: string,
  size = 480
): Promise<string | null> {
  if (typeof document === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.clearRect(0, 0, size, size);
        ctx.save();
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        // Cover-fit crop (slightly upper-biased to keep faces centered)
        const scale = Math.max(size / img.width, size / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const dx = (size - drawW) / 2;
        const dy = Math.min(0, (size - drawH) * 0.32);
        ctx.drawImage(img, dx, dy, drawW, drawH);
        ctx.restore();

        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawFrontToPdf(
  doc: jsPDF,
  card: DigitalCardData,
  qrDataUrl: string,
  circularPhotoPng: string | null,
  offsetX: number,
  offsetY: number,
  bleedMm: number
) {
  const w = 54;
  const h = 85.6;
  const x = offsetX + bleedMm;
  const y = offsetY + bleedMm;
  const isPlumber = card.cardType === "plumber_privilege";

  // White card base (with bleed extension)
  doc.setFillColor(255, 255, 255);
  doc.rect(offsetX, offsetY, w + bleedMm * 2, h + bleedMm * 2, "F");

  // Top dark obsidian-red header band
  doc.setFillColor(18, 12, 14);
  doc.rect(offsetX, offsetY, w + bleedMm * 2, 19 + bleedMm, "F");
  doc.setFillColor(212, 0, 15);
  doc.rect(offsetX, y + 17.5, w + bleedMm * 2, 2.2, "F");

  // Brand title
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("WARBA", x + 29, y + 7.2, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("TRADERS", x + 29, y + 11.2, { align: "center" });
  doc.setFontSize(5.0);
  doc.setTextColor(230, 230, 230);
  doc.text(card.branchAddress || "Muttanchery Road, Pullaloor, Calicut", x + 31.5, y + 15.0, {
    align: "center",
  });

/**
 * Draws the authentic WARBA TRADERS circular chevron emblem in crisp vector graphics.
 */
function drawWarbaChevronLogoPdf(doc: jsPDF, cx: number, cy: number, r: number) {
  // Subtle champagne-gold outer rim
  doc.setFillColor(217, 164, 65);
  doc.circle(cx, cy, r + 0.35, "F");
  // Primary crimson circle
  doc.setFillColor(204, 0, 18);
  doc.circle(cx, cy, r, "F");
  // Crisp white architectural chevron peak
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(r * 0.24);
  doc.line(cx - r * 0.56, cy + r * 0.14, cx, cy - r * 0.44);
  doc.line(cx, cy - r * 0.44, cx + r * 0.56, cy + r * 0.14);
  // Crisp lower white accent chevron
  doc.setLineWidth(r * 0.14);
  doc.line(cx - r * 0.44, cy + r * 0.48, cx, cy + r * 0.04);
  doc.line(cx, cy + r * 0.04, cx + r * 0.44, cy + r * 0.48);
}

  // Authentic WARBA TRADERS circular chevron emblem on header left
  drawWarbaChevronLogoPdf(doc, x + 9.2, y + 8.6, 4.1);

  // Subtle champagne-gold luxury accent line under crimson header stripe
  doc.setFillColor(217, 164, 65);
  doc.rect(offsetX, y + 17.5, w + bleedMm * 2, 0.45, "F");

  // Subtle luxury diagonal security watermark lines on white body
  doc.setDrawColor(244, 245, 248);
  doc.setLineWidth(0.2);
  for (let gx = -10; gx < w + 20; gx += 7.5) {
    doc.line(x + gx, y + 18.2, x + gx - 18, y + h - 6);
  }

  // Double-ring luxury portrait frame
  const cx = x + w / 2;
  const cy = y + 30.8;
  // Soft rose outer halo
  doc.setFillColor(253, 242, 243);
  doc.circle(cx, cy, 11.4, "F");
  doc.setFillColor(246, 248, 251);
  doc.circle(cx, cy, 10.0, "F");

  if (circularPhotoPng) {
    try {
      doc.addImage(circularPhotoPng, "PNG", cx - 9.6, cy - 9.6, 19.2, 19.2);
    } catch {
      // Fallback silently if image fails
    }
  } else {
    const initials = card.fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? "")
      .join("");
    doc.setTextColor(123, 19, 30);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(initials || "WT", cx, cy + 2.2, { align: "center" });
  }

  // Crisp white inner spacer + crimson outer ring + gold hairline
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.6);
  doc.circle(cx, cy, 9.7, "S");
  doc.setDrawColor(204, 0, 18);
  doc.setLineWidth(0.95);
  doc.circle(cx, cy, 10.35, "S");

  // Name & Designation
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.8);
  doc.text(card.fullName.slice(0, 24), cx, y + 46.2, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.9);
  doc.setTextColor(71, 85, 105);
  doc.text(card.designation.slice(0, 30), cx, y + 49.7, { align: "center" });

  // Card Type Pill (Crimson with subtle gold rim for Privilege Card, Obsidian for Employee ID)
  if (isPlumber) {
    doc.setFillColor(196, 0, 20);
    doc.setDrawColor(217, 164, 65);
  } else {
    doc.setFillColor(15, 23, 42);
    doc.setDrawColor(148, 163, 184);
  }
  doc.setLineWidth(0.3);
  doc.roundedRect(x + 9, y + 51.6, 36, 5.6, 2.8, 2.8, "FD");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.text(
    isPlumber ? "PRIVILEGE CARD" : "EMPLOYEE ID CARD",
    cx,
    y + 55.3,
    { align: "center" }
  );

  // Subtle divider above metadata
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.2);
  doc.line(x + 5, y + 59.0, x + w - 5, y + 59.0);

  // Left Metadata Column
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.0);
  doc.setTextColor(100, 116, 139);
  doc.text(isPlumber ? "MEMBER ID" : "EMPLOYEE ID", x + 5.2, y + 62.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.setTextColor(15, 23, 42);
  doc.text(card.cardCode, x + 5.2, y + 65.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.0);
  doc.setTextColor(100, 116, 139);
  doc.text("DATE OF BIRTH", x + 5.2, y + 69.2);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text(card.dateOfBirth, x + 5.2, y + 72.1);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.0);
  doc.setTextColor(100, 116, 139);
  doc.text("BLOOD GROUP", x + 5.2, y + 75.6);
  doc.setFillColor(253, 242, 243);
  doc.setDrawColor(204, 0, 18);
  doc.setLineWidth(0.3);
  doc.roundedRect(x + 5.2, y + 76.4, 9.5, 3.5, 1.5, 1.5, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.8);
  doc.setTextColor(190, 18, 30);
  doc.text(card.bloodGroup, x + 9.95, y + 78.8, { align: "center" });

  // Right Framed QR Security Box
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(x + 32.8, y + 60.4, 16.4, 19.3, 1.8, 1.8, "FD");
  doc.addImage(qrDataUrl, "PNG", x + 33.7, y + 61.1, 14.6, 14.6);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(4.1);
  doc.setTextColor(123, 19, 30);
  doc.text("SCAN TO VERIFY", x + 41.0, y + 78.4, { align: "center" });

  // Sleek Dark Luxury Footer Strip with Gold Top Accent
  doc.setFillColor(217, 164, 65);
  doc.rect(offsetX, y + h - 5.1, w + bleedMm * 2, 0.4, "F");
  doc.setFillColor(18, 12, 14);
  doc.rect(offsetX, y + h - 4.7, w + bleedMm * 2, 4.7 + bleedMm, "F");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.6);
  doc.setTextColor(226, 232, 240);
  doc.text(`Issued: ${card.issuedOn}`, x + 4.5, y + h - 1.7);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(252, 211, 77);
  doc.text(`Valid: ${card.validTill}`, x + w - 4.5, y + h - 1.7, { align: "right" });
}

const STUDIO_CATEGORY_SVGS: { color: string; bg: [number, number, number]; paths: string }[] = [
  // 0: Electrical — Lucide Zap
  {
    color: "#DC2626",
    bg: [254, 242, 242],
    paths: `<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="#DC2626" fill-opacity="0.16" stroke="#DC2626" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  // 1: Lighting — Lucide Lightbulb with rays
  {
    color: "#D97706",
    bg: [255, 251, 235],
    paths: `<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" fill="#D97706" fill-opacity="0.16" stroke="#D97706" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 18h6" stroke="#D97706" stroke-width="2" stroke-linecap="round"/><path d="M10 22h4" stroke="#D97706" stroke-width="2" stroke-linecap="round"/>`,
  },
  // 2: Paint, Putty, Tile gum — Lucide PaintRoller
  {
    color: "#BE123C",
    bg: [255, 241, 242],
    paths: `<rect width="16" height="6" x="2" y="2" rx="2" fill="#BE123C" fill-opacity="0.2" stroke="#BE123C" stroke-width="2"/><path d="M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" stroke="#BE123C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect width="4" height="6" x="8" y="16" rx="1" fill="#BE123C" stroke="#BE123C" stroke-width="1.5"/>`,
  },
  // 3: Plumbing — Lucide Droplets
  {
    color: "#0284C7",
    bg: [240, 249, 255],
    paths: `<path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z" fill="#0284C7" fill-opacity="0.18" stroke="#0284C7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97" stroke="#0284C7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  // 4: Water tank — Ribbed Tank with Lid & Wave
  {
    color: "#0369A1",
    bg: [240, 249, 255],
    paths: `<rect x="4" y="6" width="16" height="15" rx="3" fill="#0369A1" fill-opacity="0.15" stroke="#0369A1" stroke-width="2"/><path d="M9 3h6v3H9z" fill="#0369A1" stroke="#0369A1" stroke-width="1.5" stroke-linejoin="round"/><path d="M4 11h16M4 16h16" stroke="#0369A1" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  // 5: Sanitary — Lucide ShowerHead
  {
    color: "#0F766E",
    bg: [240, 253, 250],
    paths: `<path d="m4 4 2.5 2.5" stroke="#0F766E" stroke-width="2" stroke-linecap="round"/><path d="M13.5 6.5a4.95 4.95 0 0 0-7 7" fill="#0F766E" fill-opacity="0.16" stroke="#0F766E" stroke-width="2" stroke-linecap="round"/><path d="M15 5 5 15" stroke="#0F766E" stroke-width="2" stroke-linecap="round"/><path d="M14 17v.01M10 16v.01M13 13v.01M16 10v.01M11 20v.01M17 14v.01M20 11v.01" stroke="#0F766E" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  // 6: CP fittings — Designer Swan-Neck Faucet
  {
    color: "#334155",
    bg: [241, 245, 249],
    paths: `<path d="M6 21v-8a5 5 0 0 1 10 0v2" stroke="#334155" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 21h7" stroke="#334155" stroke-width="2.2" stroke-linecap="round"/><path d="M16 18.5c0 1.2-1 2-1.5 2s-1.5-.8-1.5-2c0-1 1.5-2.5 1.5-2.5s1.5 1.5 1.5 2.5Z" fill="#0284C7"/>`,
  },
  // 7: Hardware — Lucide Settings / Precision Gear
  {
    color: "#4338CA",
    bg: [238, 242, 255],
    paths: `<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" fill="#4338CA" fill-opacity="0.14" stroke="#4338CA" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" stroke="#4338CA" stroke-width="2"/>`,
  },
  // 8: Locks — Lucide Lock
  {
    color: "#B45309",
    bg: [254, 243, 199],
    paths: `<rect width="18" height="11" x="3" y="11" rx="2" ry="2" fill="#B45309" fill-opacity="0.16" stroke="#B45309" stroke-width="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="#B45309" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16.5" r="1.4" fill="#B45309"/>`,
  },
  // 9: Tools — Lucide Wrench
  {
    color: "#1E293B",
    bg: [241, 245, 249],
    paths: `<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" fill="#1E293B" fill-opacity="0.15" stroke="#1E293B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  // 10: Hand tools — Lucide Hammer
  {
    color: "#7B131E",
    bg: [253, 242, 243],
    paths: `<path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9" fill="#7B131E" fill-opacity="0.18" stroke="#7B131E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="m18 15 4-4" stroke="#7B131E" stroke-width="2" stroke-linecap="round"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5" fill="#7B131E" fill-opacity="0.14" stroke="#7B131E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
];

async function rasterizeStudioIcons(size = 128): Promise<(string | null)[]> {
  if (typeof document === "undefined") {
    return STUDIO_CATEGORY_SVGS.map(() => null);
  }
  return Promise.all(
    STUDIO_CATEGORY_SVGS.map(
      (item) =>
        new Promise<string | null>((resolve) => {
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none">${item.paths}</svg>`;
          const img = new Image();
          img.onload = () => {
            try {
              const canvas = document.createElement("canvas");
              canvas.width = size;
              canvas.height = size;
              const ctx = canvas.getContext("2d");
              if (!ctx) {
                resolve(null);
                return;
              }
              ctx.clearRect(0, 0, size, size);
              ctx.drawImage(img, 0, 0, size, size);
              resolve(canvas.toDataURL("image/png"));
            } catch {
              resolve(null);
            }
          };
          img.onerror = () => resolve(null);
          img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        })
    )
  );
}

function drawBackToPdf(
  doc: jsPDF,
  card: DigitalCardData,
  studioIconPngs: (string | null)[],
  offsetX: number,
  offsetY: number,
  bleedMm: number
) {
  const w = 54;
  const h = 85.6;
  const x = offsetX + bleedMm;
  const y = offsetY + bleedMm;

  doc.setFillColor(255, 255, 255);
  doc.rect(offsetX, offsetY, w + bleedMm * 2, h + bleedMm * 2, "F");

  // Top Header with gold hairline + authentic WARBA chevron mark
  doc.setFillColor(18, 12, 14);
  doc.rect(offsetX, offsetY, w + bleedMm * 2, 17 + bleedMm, "F");
  doc.setFillColor(212, 0, 15);
  doc.rect(offsetX, y + 15.6, w + bleedMm * 2, 1.9, "F");
  doc.setFillColor(217, 164, 65);
  doc.rect(offsetX, y + 17.5, w + bleedMm * 2, 0.4, "F");

  // Subtle WARBA emblem on back header left
  doc.setFillColor(217, 164, 65);
  doc.circle(x + 8.4, y + 8.2, 3.1, "F");
  doc.setFillColor(204, 0, 18);
  doc.circle(x + 8.4, y + 8.2, 2.8, "F");
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.65);
  doc.line(x + 6.9, y + 8.7, x + 8.4, y + 7.0);
  doc.line(x + 8.4, y + 7.0, x + 9.9, y + 8.7);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.0);
  doc.text("WARBA TRADERS", x + 30.2, y + 8.2, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.1);
  doc.setTextColor(226, 232, 240);
  doc.text(card.branchAddress || "Muttanchery Road, Pullaloor, Calicut", x + 30.2, y + 12.2, {
    align: "center",
  });

  // Our Product Range Red Pill with gold accent rim
  doc.setFillColor(196, 0, 20);
  doc.setDrawColor(217, 164, 65);
  doc.setLineWidth(0.28);
  doc.roundedRect(x + 10.5, y + 20.2, 33, 5.4, 2.7, 2.7, "FD");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.text("OUR PRODUCT RANGE", x + w / 2, y + 23.8, { align: "center" });

function drawCategoryIconPdf(doc: jsPDF, idx: number, cx: number, cy: number) {
  const isRed = idx < 3;
  doc.setDrawColor(isRed ? 204 : 30, isRed ? 0 : 41, isRed ? 18 : 59);
  doc.setFillColor(isRed ? 204 : 30, isRed ? 0 : 41, isRed ? 18 : 59);
  doc.setLineWidth(0.35);

  switch (idx) {
    case 0: // Electrical (lightning bolt)
      doc.line(cx + 0.4, cy - 1.6, cx - 0.8, cy + 0.1);
      doc.line(cx - 0.8, cy + 0.1, cx + 0.2, cy + 0.1);
      doc.line(cx + 0.2, cy + 0.1, cx - 0.5, cy + 1.6);
      break;
    case 1: // Lighting (bulb)
      doc.circle(cx, cy - 0.4, 1.1, "S");
      doc.line(cx - 0.5, cy + 0.9, cx + 0.5, cy + 0.9);
      doc.line(cx - 0.4, cy + 1.4, cx + 0.4, cy + 1.4);
      break;
    case 2: // Paint, Putty, Tile gum (paint roller)
      doc.roundedRect(cx - 1.3, cy - 1.4, 2.2, 1.0, 0.2, 0.2, "F");
      doc.line(cx + 0.9, cy - 0.9, cx + 1.3, cy - 0.9);
      doc.line(cx + 1.3, cy - 0.9, cx + 1.3, cy + 0.1);
      doc.line(cx + 1.3, cy + 0.1, cx, cy + 0.1);
      doc.line(cx, cy + 0.1, cx, cy + 1.5);
      break;
    case 3: // Plumbing (water drop)
      doc.circle(cx, cy + 0.4, 1.0, "S");
      doc.line(cx - 0.9, cy + 0.1, cx, cy - 1.5);
      doc.line(cx + 0.9, cy + 0.1, cx, cy - 1.5);
      break;
    case 4: // Water tank (ribbed tank)
      doc.roundedRect(cx - 1.2, cy - 1.1, 2.4, 2.5, 0.3, 0.3, "S");
      doc.line(cx - 0.6, cy - 1.5, cx + 0.6, cy - 1.5);
      doc.line(cx - 1.2, cy - 0.2, cx + 1.2, cy - 0.2);
      doc.line(cx - 1.2, cy + 0.6, cx + 1.2, cy + 0.6);
      break;
    case 5: // Sanitary (shower head + droplets)
      doc.line(cx - 1.2, cy - 1.2, cx + 0.4, cy - 1.2);
      doc.line(cx + 0.4, cy - 1.2, cx + 0.4, cy - 0.5);
      doc.line(cx - 0.4, cy - 0.5, cx + 1.2, cy - 0.5);
      doc.circle(cx - 0.2, cy + 0.5, 0.18, "F");
      doc.circle(cx + 0.4, cy + 0.8, 0.18, "F");
      doc.circle(cx + 1.0, cy + 0.5, 0.18, "F");
      break;
    case 6: // CP fittings (tap/faucet)
      doc.line(cx - 1.3, cy, cx + 1.0, cy);
      doc.line(cx + 1.0, cy, cx + 1.0, cy + 0.8);
      doc.line(cx - 0.2, cy - 0.9, cx - 0.2, cy);
      doc.line(cx - 0.9, cy - 0.9, cx + 0.5, cy - 0.9);
      break;
    case 7: // Hardware (hex nut / gear)
      doc.circle(cx, cy, 1.3, "S");
      doc.circle(cx, cy, 0.55, "S");
      break;
    case 8: // Locks (padlock)
      doc.roundedRect(cx - 1.1, cy - 0.3, 2.2, 1.7, 0.3, 0.3, "S");
      doc.circle(cx, cy - 0.6, 0.7, "S");
      doc.circle(cx, cy + 0.55, 0.25, "F");
      break;
    case 9: // Tools (crossed wrench/screwdriver)
      doc.line(cx - 1.2, cy - 1.2, cx + 1.2, cy + 1.2);
      doc.line(cx + 1.2, cy - 1.2, cx - 1.2, cy + 1.2);
      doc.circle(cx - 1.1, cy - 1.1, 0.45, "S");
      break;
    default: // Hand tools (hammer)
      doc.rect(cx - 1.1, cy - 1.3, 2.2, 0.9, "F");
      doc.line(cx, cy - 0.4, cx, cy + 1.5);
      break;
  }
}

  // 11 Category Tiles (3x3 + 2 centered) with crisp vector icons
  const tileW = 15.2;
  const tileH = 10.6;
  const gap = 1.6;
  const startY = y + 28.2;

  PRODUCT_RANGE_BACK.forEach((label, i) => {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const rowItems = row === 3 ? 2 : 3;
    const totalRowW = rowItems * tileW + (rowItems - 1) * gap;
    const startX = x + (w - totalRowW) / 2;
    const tx = startX + col * (tileW + gap);
    const ty = startY + row * (tileH + gap);

    const meta = STUDIO_CATEGORY_SVGS[i]!;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(i < 3 ? 254 : 226, i < 3 ? 205 : 232, i < 3 ? 211 : 240);
    doc.setLineWidth(0.28);
    doc.roundedRect(tx, ty, tileW, tileH, 1.9, 1.9, "FD");

    // Soft circular tinted badge behind studio SVG icon
    doc.setFillColor(meta.bg[0], meta.bg[1], meta.bg[2]);
    doc.circle(tx + tileW / 2, ty + 3.5, 2.45, "F");

    const iconPng = studioIconPngs[i];
    if (iconPng) {
      try {
        doc.addImage(iconPng, "PNG", tx + tileW / 2 - 1.85, ty + 1.65, 3.7, 3.7);
      } catch {
        drawCategoryIconPdf(doc, i, tx + tileW / 2, ty + 3.5);
      }
    } else {
      drawCategoryIconPdf(doc, i, tx + tileW / 2, ty + 3.5);
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(4.7);
    doc.setTextColor(i < 3 ? 190 : 15, i < 3 ? 18 : 23, i < 3 ? 30 : 42);
    const lines = doc.splitTextToSize(label, tileW - 1.6);
    doc.text(lines, tx + tileW / 2, ty + 7.6, { align: "center" });
  });

  // Bottom Contact Wave with champagne-gold hairline
  doc.setFillColor(217, 164, 65);
  doc.rect(offsetX, y + h - 11.0, w + bleedMm * 2, 0.45, "F");
  doc.setFillColor(212, 0, 15);
  doc.rect(offsetX, y + h - 10.6, w + bleedMm * 2, 1.6, "F");
  doc.setFillColor(18, 12, 14);
  doc.rect(offsetX, y + h - 9, w + bleedMm * 2, 9 + bleedMm, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.6);
  doc.text(
    card.contactPhones || "8089983111  |  8714053111",
    x + w / 2,
    y + h - 3.6,
    { align: "center" }
  );
}

/**
 * Generates and downloads a real CR80 vertical PDF (54mm × 85.6mm, optional 3mm bleed).
 */
export async function downloadCardPdf(
  card: DigitalCardData,
  mode: "front" | "back" | "combined" | "a4",
  includeBleed = false
): Promise<void> {
  const qrUrl = getCardVerificationUrl(card);
  const qrDataUrl = await generateQrDataUrl(qrUrl, 320);
  const circularPhotoPng = card.photoDataUrl
    ? await createCircularPhotoDataUrl(card.photoDataUrl, 480)
    : null;
  const studioIconPngs =
    mode === "front" ? [] : await rasterizeStudioIcons(128);

  if (mode === "a4") {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(`WARBA TRADERS — Printable CR80 Sheet (${card.cardCode})`, 15, 14);
    // Front & Back side by side at true 54 × 85.6 mm scale
    drawFrontToPdf(doc, card, qrDataUrl, circularPhotoPng, 24, 24, 0);
    drawBackToPdf(doc, card, studioIconPngs, 96, 24, 0);
    // Dashed trim guides
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.2);
    doc.rect(24, 24, 54, 85.6);
    doc.rect(96, 24, 54, 85.6);
    doc.save(`${card.cardCode}_A4_PrintSheet.pdf`);
    return;
  }

  const bleed = includeBleed ? 3 : 0;
  const pageW = 54 + bleed * 2;
  const pageH = 85.6 + bleed * 2;
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [pageW, pageH],
  });

  if (mode === "front" || mode === "combined") {
    drawFrontToPdf(doc, card, qrDataUrl, circularPhotoPng, 0, 0, bleed);
  }
  if (mode === "combined") {
    doc.addPage([pageW, pageH], "portrait");
    drawBackToPdf(doc, card, studioIconPngs, 0, 0, bleed);
  } else if (mode === "back") {
    drawBackToPdf(doc, card, studioIconPngs, 0, 0, bleed);
  }

  doc.save(`${card.cardCode}_CR80_${mode}.pdf`);
}

function drawCategoryIconCanvas(
  ctx: CanvasRenderingContext2D,
  idx: number,
  cx: number,
  cy: number
) {
  const color = idx < 3 ? "#CC0012" : "#1E293B";
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (idx) {
    case 0: // Electrical (bolt)
      ctx.beginPath();
      ctx.moveTo(cx + 5, cy - 20);
      ctx.lineTo(cx - 10, cy + 2);
      ctx.lineTo(cx + 2, cy + 2);
      ctx.lineTo(cx - 6, cy + 20);
      ctx.stroke();
      break;
    case 1: // Lighting (bulb)
      ctx.beginPath();
      ctx.arc(cx, cy - 4, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy + 13);
      ctx.lineTo(cx + 7, cy + 13);
      ctx.moveTo(cx - 5, cy + 19);
      ctx.lineTo(cx + 5, cy + 19);
      ctx.stroke();
      break;
    case 2: // Paint roller
      ctx.fillRect(cx - 16, cy - 18, 26, 12);
      ctx.beginPath();
      ctx.moveTo(cx + 10, cy - 12);
      ctx.lineTo(cx + 16, cy - 12);
      ctx.lineTo(cx + 16, cy + 2);
      ctx.lineTo(cx, cy + 2);
      ctx.lineTo(cx, cy + 18);
      ctx.stroke();
      break;
    case 3: // Plumbing (water drop)
      ctx.beginPath();
      ctx.moveTo(cx, cy - 18);
      ctx.bezierCurveTo(cx + 15, cy, cx + 15, cy + 18, cx, cy + 18);
      ctx.bezierCurveTo(cx - 15, cy + 18, cx - 15, cy, cx, cy - 18);
      ctx.stroke();
      break;
    case 4: // Water tank
      ctx.strokeRect(cx - 14, cy - 13, 28, 30);
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 18);
      ctx.lineTo(cx + 8, cy - 18);
      ctx.moveTo(cx - 14, cy - 2);
      ctx.lineTo(cx + 14, cy - 2);
      ctx.moveTo(cx - 14, cy + 8);
      ctx.lineTo(cx + 14, cy + 8);
      ctx.stroke();
      break;
    case 5: // Sanitary (shower)
      ctx.beginPath();
      ctx.moveTo(cx - 15, cy - 15);
      ctx.lineTo(cx + 5, cy - 15);
      ctx.lineTo(cx + 5, cy - 5);
      ctx.moveTo(cx - 6, cy - 5);
      ctx.lineTo(cx + 16, cy - 5);
      ctx.stroke();
      for (const dx of [-3, 5, 13]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + 10, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 6: // CP fittings (faucet)
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy);
      ctx.lineTo(cx + 12, cy);
      ctx.lineTo(cx + 12, cy + 12);
      ctx.moveTo(cx - 2, cy - 12);
      ctx.lineTo(cx - 2, cy);
      ctx.moveTo(cx - 11, cy - 12);
      ctx.lineTo(cx + 7, cy - 12);
      ctx.stroke();
      break;
    case 7: // Hardware (nut/gear)
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 8: // Locks (padlock)
      ctx.strokeRect(cx - 13, cy - 3, 26, 20);
      ctx.beginPath();
      ctx.arc(cx, cy - 5, 8, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy + 7, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 9: // Tools
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy - 14);
      ctx.lineTo(cx + 14, cy + 14);
      ctx.moveTo(cx + 14, cy - 14);
      ctx.lineTo(cx - 14, cy + 14);
      ctx.stroke();
      break;
    default: // Hand tools (hammer)
      ctx.fillRect(cx - 14, cy - 16, 28, 11);
      ctx.beginPath();
      ctx.moveTo(cx, cy - 5);
      ctx.lineTo(cx, cy + 18);
      ctx.stroke();
      break;
  }
  ctx.restore();
}

/**
 * Generates and downloads a genuine 300 DPI equivalent PNG (638 × 1011 px for CR80 54×85.6mm).
 */
export async function downloadCardPng300Dpi(
  card: DigitalCardData,
  side: "front" | "back"
): Promise<void> {
  const width = 638; // 54 mm at 300 DPI
  const height = 1011; // 85.6 mm at 300 DPI
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isPlumber = card.cardType === "plumber_privilege";

  // White background
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  // Header obsidian wave
  const headerGrad = ctx.createLinearGradient(0, 0, width, 210);
  headerGrad.addColorStop(0, "#4B060D");
  headerGrad.addColorStop(0.55, "#110B0D");
  headerGrad.addColorStop(1, "#2A060B");
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, width, 215);
  ctx.fillStyle = "#D4000F";
  ctx.fillRect(0, 204, width, 16);

  // Brand title
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.font = "900 44px system-ui, sans-serif";
  ctx.fillText("WARBA", width / 2 + 24, 92);
  ctx.font = "400 36px system-ui, sans-serif";
  ctx.fillText("TRADERS", width / 2 + 24, 134);
  ctx.font = "500 20px system-ui, sans-serif";
  ctx.fillStyle = "#E2E8F0";
  ctx.fillText(card.branchAddress || "Muttanchery Road, Pullaloor, Calicut", width / 2 + 24, 172);

  // Red circular emblem
  ctx.fillStyle = "#E10615";
  ctx.beginPath();
  ctx.arc(140, 108, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 42px system-ui, sans-serif";
  ctx.fillText("W", 140, 124);

  if (side === "front") {
    // Portrait ring background
    ctx.fillStyle = "#F1F5F9";
    ctx.beginPath();
    ctx.arc(width / 2, 355, 118, 0, Math.PI * 2);
    ctx.fill();

    let drewPhoto = false;
    if (card.photoDataUrl) {
      const circularPng = await createCircularPhotoDataUrl(card.photoDataUrl, 480);
      if (circularPng) {
        const avatarImg = new Image();
        await new Promise<void>((resolve) => {
          avatarImg.onload = () => resolve();
          avatarImg.onerror = () => resolve();
          avatarImg.src = circularPng;
        });
        if (avatarImg.complete && avatarImg.naturalWidth > 0) {
          ctx.drawImage(avatarImg, width / 2 - 115, 355 - 115, 230, 230);
          drewPhoto = true;
        }
      }
    }

    if (!drewPhoto) {
      const initials = card.fullName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase() ?? "")
        .join("");
      ctx.fillStyle = "#7B131E";
      ctx.font = "900 72px system-ui, sans-serif";
      ctx.fillText(initials || "WT", width / 2, 380);
    }

    // Crisp crimson outer portrait ring drawn cleanly on top
    ctx.strokeStyle = "#C80D1B";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(width / 2, 355, 118, 0, Math.PI * 2);
    ctx.stroke();

    // Name & Designation
    ctx.fillStyle = "#0F172A";
    ctx.font = "900 44px system-ui, sans-serif";
    ctx.fillText(card.fullName, width / 2, 540);
    ctx.fillStyle = "#334155";
    ctx.font = "600 28px system-ui, sans-serif";
    ctx.fillText(card.designation, width / 2, 584);

    // Card type pill
    ctx.fillStyle = isPlumber ? "#CC0012" : "#0F172A";
    ctx.beginPath();
    ctx.roundRect(105, 612, 428, 66, 33);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 30px system-ui, sans-serif";
    ctx.fillText(
      isPlumber ? "Privilege Card" : "Employee ID Card",
      width / 2,
      655
    );

    // Left details
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748B";
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.fillText(isPlumber ? "Member ID" : "Employee ID", 56, 730);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 26px monospace";
    ctx.fillText(card.cardCode, 56, 764);

    ctx.fillStyle = "#64748B";
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.fillText("Date of Birth", 56, 814);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 25px system-ui, sans-serif";
    ctx.fillText(card.dateOfBirth, 56, 846);

    ctx.fillStyle = "#64748B";
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.fillText("Blood Group", 56, 892);
    ctx.fillStyle = "#CC0012";
    ctx.font = "800 25px system-ui, sans-serif";
    ctx.fillText(card.bloodGroup, 56, 924);

    ctx.fillStyle = "#475569";
    ctx.font = "700 18px system-ui, sans-serif";
    ctx.fillText(`Issued: ${card.issuedOn}   |   Valid: ${card.validTill}`, 56, 974);

    // Real QR code
    const qrDataUrl = await generateQrDataUrl(getCardVerificationUrl(card), 210);
    const img = new Image();
    await new Promise<void>((resolve) => {
      img.onload = () => {
        ctx.drawImage(img, 396, 710, 190, 190);
        resolve();
      };
      img.src = qrDataUrl;
    });
  } else {
    // Back side
    ctx.fillStyle = "#CC0012";
    ctx.beginPath();
    ctx.roundRect(120, 248, 398, 60, 30);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 28px system-ui, sans-serif";
    ctx.fillText("Our Product Range", width / 2, 288);

    const tileW = 180;
    const tileH = 126;
    const gap = 18;
    PRODUCT_RANGE_BACK.forEach((label, i) => {
      const row = Math.floor(i / 3);
      const col = i % 3;
      const count = row === 3 ? 2 : 3;
      const totalW = count * tileW + (count - 1) * gap;
      const sx = (width - totalW) / 2;
      const tx = sx + col * (tileW + gap);
      const ty = 336 + row * (tileH + gap);

      ctx.fillStyle = "#F8FAFC";
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tileW, tileH, 18);
      ctx.fill();
      ctx.stroke();

      drawCategoryIconCanvas(ctx, i, tx + tileW / 2, ty + 42);

      ctx.fillStyle = i < 3 ? "#CC0012" : "#0F172A";
      ctx.font = "800 19px system-ui, sans-serif";
      ctx.fillText(label.slice(0, 18), tx + tileW / 2, ty + 96);
    });

    ctx.fillStyle = "#110B0D";
    ctx.fillRect(0, height - 104, width, 104);
    ctx.fillStyle = "#D4000F";
    ctx.fillRect(0, height - 116, width, 14);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 28px system-ui, sans-serif";
    ctx.fillText(card.contactPhones || "8089983111 | 8714053111", width / 2, height - 42);
  }

  const link = document.createElement("a");
  link.download = `${card.cardCode}_${side}_300dpi.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
