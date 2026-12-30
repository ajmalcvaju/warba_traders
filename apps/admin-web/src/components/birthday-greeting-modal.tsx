"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, MessageCircle, Share2, Sparkles, X } from "lucide-react";
import type { BirthdayPerson } from "@/lib/birthdays";
import { getInitials } from "@/lib/utils";

type CardThemeId = "royal_maroon" | "midnight_gold" | "festive_ivory";

interface ThemePalette {
  id: CardThemeId;
  label: string;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  borderOuter: string;
  borderInner: string;
  accent: string;
  goldLight: string;
  goldMid: string;
  goldDark: string;
  nameColor: string;
  bodyColor: string;
  mutedColor: string;
  pillText: string;
  msgCardBg: string;
  msgCardBorder: string;
  footerBg: string;
  footerText: string;
  balloonMain: string;
  balloonAlt: string;
  latticeColor: string;
}

const THEMES: ThemePalette[] = [
  {
    id: "royal_maroon",
    label: "Royal Maroon & Gold",
    bgTop: "#4A050D",
    bgMid: "#7B131E",
    bgBottom: "#230307",
    borderOuter: "#F0C86E",
    borderInner: "rgba(240, 200, 110, 0.36)",
    accent: "#F8D88A",
    goldLight: "#FFF5CE",
    goldMid: "#F2C357",
    goldDark: "#B98018",
    nameColor: "#FFFFFF",
    bodyColor: "#FFF5F6",
    mutedColor: "#ECC8CE",
    pillText: "#361504",
    msgCardBg: "rgba(20, 3, 6, 0.34)",
    msgCardBorder: "rgba(244, 206, 116, 0.28)",
    footerBg: "rgba(15, 2, 5, 0.65)",
    footerText: "#F8DC98",
    balloonMain: "#D99B26",
    balloonAlt: "#A81324",
    latticeColor: "rgba(255, 224, 150, 0.045)",
  },
  {
    id: "midnight_gold",
    label: "Midnight & Gold",
    bgTop: "#090F1F",
    bgMid: "#14203C",
    bgBottom: "#060A14",
    borderOuter: "#FACC15",
    borderInner: "rgba(250, 204, 21, 0.34)",
    accent: "#FDE68A",
    goldLight: "#FEF9C3",
    goldMid: "#FACC15",
    goldDark: "#B45309",
    nameColor: "#FFFFFF",
    bodyColor: "#E2E8F0",
    mutedColor: "#94A3B8",
    pillText: "#1C1403",
    msgCardBg: "rgba(2, 6, 23, 0.48)",
    msgCardBorder: "rgba(250, 204, 21, 0.28)",
    footerBg: "rgba(2, 6, 23, 0.72)",
    footerText: "#FDE68A",
    balloonMain: "#EAB308",
    balloonAlt: "#2563EB",
    latticeColor: "rgba(253, 224, 71, 0.04)",
  },
  {
    id: "festive_ivory",
    label: "Festive Ivory & Crimson",
    bgTop: "#FFFDF7",
    bgMid: "#FDF4E3",
    bgBottom: "#F6E5C6",
    borderOuter: "#7B131E",
    borderInner: "rgba(180, 122, 34, 0.42)",
    accent: "#9A3412",
    goldLight: "#B91C1C",
    goldMid: "#7B131E",
    goldDark: "#4C0510",
    nameColor: "#1E293B",
    bodyColor: "#334155",
    mutedColor: "#64748B",
    pillText: "#FFFFFF",
    msgCardBg: "rgba(255, 255, 255, 0.72)",
    msgCardBorder: "rgba(123, 19, 30, 0.18)",
    footerBg: "#7B131E",
    footerText: "#FEF3C7",
    balloonMain: "#7B131E",
    balloonAlt: "#D97706",
    latticeColor: "rgba(123, 19, 30, 0.035)",
  },
];

function toTitleCase(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((w) =>
      w.length <= 2 && w === w.toUpperCase()
        ? w
        : w.charAt(0).toUpperCase() + w.slice(1)
    )
    .join(" ");
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawBalloon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  stringLen: number,
  tiltRad: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);

  // Delicate curling string
  ctx.strokeStyle = "rgba(255, 240, 195, 0.48)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, ry + 5);
  ctx.bezierCurveTo(-12, ry + stringLen * 0.35, 14, ry + stringLen * 0.7, -4, ry + stringLen);
  ctx.stroke();

  // Knot
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-5, ry + 4);
  ctx.lineTo(5, ry + 4);
  ctx.lineTo(0, ry - 2);
  ctx.closePath();
  ctx.fill();

  // Glossy balloon body
  const grad = ctx.createRadialGradient(-rx * 0.32, -ry * 0.32, rx * 0.08, 0, 0, ry * 1.15);
  grad.addColorStop(0, "rgba(255,255,255,0.62)");
  grad.addColorStop(0.28, color);
  grad.addColorStop(1, "rgba(15, 5, 5, 0.55)");

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Specular shine highlight
  ctx.fillStyle = "rgba(255,255,255,0.42)";
  ctx.beginPath();
  ctx.ellipse(-rx * 0.34, -ry * 0.34, rx * 0.16, ry * 0.24, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flipX: number,
  flipY: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, flipY);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;

  // Outer L filigree
  ctx.beginPath();
  ctx.moveTo(0, 72);
  ctx.lineTo(0, 12);
  ctx.quadraticCurveTo(0, 0, 12, 0);
  ctx.lineTo(72, 0);
  ctx.stroke();

  // Inner diamond flourish
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, 52);
  ctx.lineTo(14, 14);
  ctx.lineTo(52, 14);
  ctx.stroke();

  // Corner gem dot
  ctx.beginPath();
  ctx.arc(22, 22, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLaurelArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  side: -1 | 1,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  const leafCount = 7;
  for (let i = 0; i < leafCount; i++) {
    const t = i / (leafCount - 1);
    const angle =
      side === -1
        ? Math.PI * (0.62 + t * 0.36)
        : Math.PI * (0.38 - t * 0.36);
    const lx = cx + Math.cos(angle) * radius;
    const ly = cy + Math.sin(angle) * radius;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle + (side === -1 ? -0.6 : 0.6));
    ctx.beginPath();
    ctx.ellipse(0, 0, 13 - t * 3, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function loadCorsImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function BirthdayGreetingModal({
  person,
  onClose,
}: {
  person: BirthdayPerson | null;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [themeId, setThemeId] = useState<CardThemeId>("royal_maroon");
  const [customMessage, setCustomMessage] = useState("");
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    if (!person) return;
    setCustomMessage(
      person.roleLabel === "Employee"
        ? `Wishing you a joyful birthday filled with good health, happiness, and continued success. Thank you for being a valued part of the WARBA TRADERS family!`
        : `Wishing you a wonderful birthday filled with health, prosperity, and great projects ahead. Thank you for your continued trust and partnership with WARBA TRADERS!`
    );
  }, [person]);

  useEffect(() => {
    if (!person || !canvasRef.current) return;
    let cancelled = false;

    const renderCard = async () => {
      setRendering(true);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const W = 1080;
      const H = 1350;
      canvas.width = W;
      canvas.height = H;

      const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];
      const displayName = toTitleCase(person.fullName);

      // 1. Rich Multi-Stop Radial + Linear Background
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, theme.bgTop);
      bgGrad.addColorStop(0.48, theme.bgMid);
      bgGrad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // 2. Subtle Signature Architectural Diamond Lattice Pattern
      ctx.save();
      ctx.strokeStyle = theme.latticeColor;
      ctx.lineWidth = 1.5;
      const step = 64;
      for (let x = -H; x < W + H; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + H, H);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x + H, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Soft Golden Sunburst Rays + Ambient Glow Behind Portrait
      const pCx = W / 2;
      const pCy = 550;
      ctx.save();
      const rayCount = 24;
      for (let i = 0; i < rayCount; i++) {
        const a1 = (i * Math.PI * 2) / rayCount;
        const a2 = a1 + Math.PI / (rayCount * 1.9);
        ctx.beginPath();
        ctx.moveTo(pCx, pCy);
        ctx.arc(pCx, pCy, 560, a1, a2);
        ctx.closePath();
        ctx.fillStyle =
          theme.id === "festive_ivory"
            ? "rgba(180, 128, 42, 0.035)"
            : "rgba(255, 224, 140, 0.04)";
        ctx.fill();
      }
      const haloGrad = ctx.createRadialGradient(pCx, pCy, 40, pCx, pCy, 450);
      haloGrad.addColorStop(
        0,
        theme.id === "festive_ivory"
          ? "rgba(217, 119, 6, 0.16)"
          : "rgba(244, 206, 116, 0.34)"
      );
      haloGrad.addColorStop(0.55, "rgba(244, 206, 116, 0.08)");
      haloGrad.addColorStop(1, "rgba(244, 206, 116, 0)");
      ctx.fillStyle = haloGrad;
      ctx.fillRect(0, 80, W, 940);
      ctx.restore();

      // 4. Festive Floating Balloons (Top Left & Top Right)
      drawBalloon(ctx, 138, 228, 42, 52, theme.balloonMain, 135, -0.14);
      drawBalloon(ctx, 205, 286, 32, 40, theme.balloonAlt, 108, 0.1);
      drawBalloon(ctx, W - 138, 228, 42, 52, theme.balloonMain, 135, 0.14);
      drawBalloon(ctx, W - 205, 286, 32, 40, theme.balloonAlt, 108, -0.1);

      // 5. Confetti Ribbons, Gold Stars & Bokeh Lights
      ctx.save();
      const confetti = [
        [290, 210, 18, 6, 0.4, theme.goldLight],
        [790, 215, 18, 6, -0.45, theme.goldLight],
        [150, 460, 16, 5, 0.7, theme.accent],
        [930, 470, 16, 5, -0.65, theme.accent],
        [240, 680, 14, 5, -0.3, theme.goldMid],
        [840, 690, 14, 5, 0.35, theme.goldMid],
        [175, 895, 16, 5, 0.5, theme.goldLight],
        [905, 900, 16, 5, -0.5, theme.goldLight],
      ] as const;
      for (const [cx, cy, cw, ch, rot, col] of confetti) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.75;
        drawRoundedRect(ctx, -cw / 2, -ch / 2, cw, ch, 3);
        ctx.fill();
        ctx.restore();
      }

      const sparkles = [
        { x: 255, y: 150, r: 14, a: 0.85 },
        { x: 825, y: 150, r: 14, a: 0.85 },
        { x: 140, y: 580, r: 12, a: 0.65 },
        { x: 940, y: 580, r: 12, a: 0.65 },
        { x: 225, y: 805, r: 10, a: 0.6 },
        { x: 855, y: 805, r: 10, a: 0.6 },
      ];
      ctx.fillStyle = theme.goldLight;
      for (const sp of sparkles) {
        ctx.globalAlpha = sp.a;
        drawFourPointStar(ctx, sp.x, sp.y, sp.r, sp.r * 0.32);
      }
      ctx.restore();

      // 6. Double Luxury Border + 4 Ornate Corner Filigrees
      ctx.save();
      const borderGrad = ctx.createLinearGradient(40, 40, W - 40, H - 40);
      borderGrad.addColorStop(0, theme.goldLight);
      borderGrad.addColorStop(0.5, theme.borderOuter);
      borderGrad.addColorStop(1, theme.goldLight);
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 4;
      drawRoundedRect(ctx, 38, 38, W - 76, H - 76, 44);
      ctx.stroke();

      ctx.strokeStyle = theme.borderInner;
      ctx.lineWidth = 1.8;
      drawRoundedRect(ctx, 56, 56, W - 112, H - 112, 34);
      ctx.stroke();

      drawCornerOrnament(ctx, 72, 72, 1, 1, theme.borderOuter);
      drawCornerOrnament(ctx, W - 72, 72, -1, 1, theme.borderOuter);
      drawCornerOrnament(ctx, 72, H - 72, 1, -1, theme.borderOuter);
      drawCornerOrnament(ctx, W - 72, H - 72, -1, -1, theme.borderOuter);
      ctx.restore();

      // 7. Official WARBA TRADERS Brand Header (3-Chevron Emblem)
      const emblemCx = W / 2 - 178;
      const emblemCy = 132;
      ctx.save();
      ctx.beginPath();
      ctx.arc(emblemCx, emblemCy, 34, 0, Math.PI * 2);
      ctx.fillStyle = theme.id === "festive_ivory" ? "#7B131E" : "#FFFFFF";
      ctx.fill();
      ctx.fillStyle = theme.id === "festive_ivory" ? "#FFFFFF" : "#7B131E";
      // Top chevron
      ctx.beginPath();
      ctx.moveTo(emblemCx, emblemCy - 21);
      ctx.lineTo(emblemCx + 21, emblemCy - 2);
      ctx.lineTo(emblemCx + 21, emblemCy + 7);
      ctx.lineTo(emblemCx, emblemCy - 12);
      ctx.lineTo(emblemCx - 21, emblemCy + 7);
      ctx.lineTo(emblemCx - 21, emblemCy - 2);
      ctx.closePath();
      ctx.fill();
      // Middle chevron
      ctx.beginPath();
      ctx.moveTo(emblemCx, emblemCy - 2);
      ctx.lineTo(emblemCx + 18, emblemCy + 14);
      ctx.lineTo(emblemCx + 18, emblemCy + 20);
      ctx.lineTo(emblemCx, emblemCy + 5);
      ctx.lineTo(emblemCx - 18, emblemCy + 20);
      ctx.lineTo(emblemCx - 18, emblemCy + 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.textAlign = "left";
      ctx.fillStyle = theme.nameColor;
      ctx.font = "900 34px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText("WARBA TRADERS", emblemCx + 48, emblemCy + 1);
      ctx.fillStyle = theme.mutedColor;
      ctx.font = "700 16px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText("PULLALOOR · CALICUT", emblemCx + 50, emblemCy + 26);

      // 8. Metallic Foil-Stamped "Happy Birthday" Headline
      ctx.textAlign = "center";
      ctx.fillStyle = theme.accent;
      ctx.font = "700 21px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText("✦   WISHING YOU A VERY   ✦", W / 2, 224);

      ctx.save();
      const titleGrad = ctx.createLinearGradient(W / 2 - 280, 240, W / 2 + 280, 340);
      titleGrad.addColorStop(0, theme.goldLight);
      titleGrad.addColorStop(0.35, theme.goldMid);
      titleGrad.addColorStop(0.65, theme.goldLight);
      titleGrad.addColorStop(1, theme.goldDark);
      ctx.shadowColor =
        theme.id === "festive_ivory"
          ? "rgba(123, 19, 30, 0.14)"
          : "rgba(0, 0, 0, 0.45)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = titleGrad;
      ctx.font = "italic 900 84px Georgia, 'Times New Roman', serif";
      ctx.fillText("Happy Birthday", W / 2, 318);
      ctx.restore();

      // 9. Portrait Frame + Laurel Wreath + Crown Star + Photo
      const pR = 166;

      // Golden laurel arcs flanking portrait
      drawLaurelArc(ctx, pCx, pCy, pR + 36, -1, theme.goldMid);
      drawLaurelArc(ctx, pCx, pCy, pR + 36, 1, theme.goldMid);

      // Outer luminous ring
      ctx.save();
      ctx.strokeStyle = theme.borderOuter;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(pCx, pCy, pR + 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Top crest star
      ctx.save();
      ctx.fillStyle = theme.goldLight;
      drawFourPointStar(ctx, pCx, pCy - pR - 22, 18, 6);
      ctx.restore();

      // Sculpted metallic gold ring
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 12;
      const ringGrad = ctx.createLinearGradient(pCx - pR, pCy - pR, pCx + pR, pCy + pR);
      ringGrad.addColorStop(0, theme.goldLight);
      ringGrad.addColorStop(0.45, theme.goldMid);
      ringGrad.addColorStop(0.75, theme.goldDark);
      ringGrad.addColorStop(1, theme.goldLight);
      ctx.fillStyle = ringGrad;
      ctx.beginPath();
      ctx.arc(pCx, pCy, pR + 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const loadedImg = person.photoUrl ? await loadCorsImage(person.photoUrl) : null;
      if (cancelled) return;

      ctx.save();
      ctx.beginPath();
      ctx.arc(pCx, pCy, pR, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();

      if (loadedImg && loadedImg.naturalWidth > 0) {
        const iw = loadedImg.naturalWidth;
        const ih = loadedImg.naturalHeight;
        const box = pR * 2;
        const scale = Math.max(box / iw, box / ih);
        const drawW = iw * scale;
        const drawH = ih * scale;
        const dx = pCx - drawW / 2;
        const dy = pCy - drawH * 0.42;
        ctx.drawImage(loadedImg, dx, dy, drawW, drawH);
      } else {
        const avGrad = ctx.createLinearGradient(pCx - pR, pCy - pR, pCx + pR, pCy + pR);
        avGrad.addColorStop(0, "#7B131E");
        avGrad.addColorStop(1, "#3A040A");
        ctx.fillStyle = avGrad;
        ctx.fillRect(pCx - pR, pCy - pR, pR * 2, pR * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "900 104px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(getInitials(displayName) || "WT", pCx, pCy + 4);
      }
      ctx.restore();

      // 10. Sculpted Metallic Role Ribbon Pill
      const roleText =
        person.roleLabel === "Employee"
          ? "★  WARBA EMPLOYEE  ★"
          : "★  REGISTERED PLUMBER  ★";
      ctx.save();
      ctx.font = "800 20px 'Segoe UI', system-ui, sans-serif";
      const pillW = Math.max(300, ctx.measureText(roleText).width + 64);
      const pillH = 48;
      const pillX = W / 2 - pillW / 2;
      const pillY = pCy + pR - 14;
      ctx.shadowColor = "rgba(0,0,0,0.32)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;
      const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX + pillW, pillY + pillH);
      pillGrad.addColorStop(0, theme.goldLight);
      pillGrad.addColorStop(0.5, theme.goldMid);
      pillGrad.addColorStop(1, theme.goldDark);
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 24);
      ctx.fillStyle = theme.id === "festive_ivory" ? "#7B131E" : pillGrad;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = theme.pillText;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(roleText, W / 2, pillY + pillH / 2 + 1);
      ctx.restore();

      // 11. Celebrant Name & Date Pill
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.shadowColor =
        theme.id === "festive_ivory"
          ? "rgba(0,0,0,0.08)"
          : "rgba(0,0,0,0.4)";
      ctx.shadowBlur = 12;
      ctx.fillStyle = theme.nameColor;
      const nameSize = displayName.length > 20 ? 50 : 62;
      ctx.font = `900 ${nameSize}px 'Segoe UI', system-ui, sans-serif`;
      ctx.fillText(displayName, W / 2, 828);
      ctx.restore();

      const dateDisplay =
        person.formattedDob !== "Not provided"
          ? person.formattedDob.replace(/\s+\d{4}$/, "")
          : new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long" });
      ctx.textAlign = "center";
      ctx.fillStyle = theme.accent;
      ctx.font = "700 25px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(`🎂  ${dateDisplay}  🎂`, W / 2, 876);

      // 12. Frosted Luxury Message Panel
      ctx.save();
      drawRoundedRect(ctx, 96, 910, W - 192, 206, 26);
      ctx.fillStyle = theme.msgCardBg;
      ctx.fill();
      ctx.strokeStyle = theme.msgCardBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = theme.bodyColor;
      ctx.font = "500 26px Georgia, 'Times New Roman', serif";
      const lines = wrapLines(ctx, customMessage, W - 260);
      const totalH = lines.slice(0, 4).length * 42;
      let msgY = 910 + (206 - totalH) / 2 + 28;
      for (const line of lines.slice(0, 4)) {
        ctx.fillText(line, W / 2, msgY);
        msgY += 42;
      }
      ctx.restore();

      // 13. Luxury Store Footer Banner
      ctx.save();
      drawRoundedRect(ctx, 96, H - 186, W - 192, 92, 24);
      ctx.fillStyle = theme.footerBg;
      ctx.fill();
      ctx.strokeStyle = theme.borderInner;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = theme.footerText;
      ctx.font = "800 24px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText("Warm Wishes from WARBA TRADERS Family", W / 2, H - 144);
      ctx.font = "600 18px 'Segoe UI', system-ui, sans-serif";
      ctx.globalAlpha = 0.9;
      ctx.fillText("Muttanchery Road, Pullaloor, Calicut  ·  8089983111", W / 2, H - 112);
      ctx.restore();

      setRendering(false);
    };

    void renderCard();
    return () => {
      cancelled = true;
    };
  }, [person, themeId, customMessage]);

  if (!person) return null;

  const safeSlug = person.fullName.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "");

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `WARBA_Birthday_${safeSlug || "Greeting"}.png`;
    link.href = canvas.toDataURL("image/png", 1.0);
    link.click();
  };

  const handleShareImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (blob && typeof navigator !== "undefined" && navigator.share) {
        const file = new File([blob], `WARBA_Birthday_${safeSlug || "Greeting"}.png`, {
          type: "image/png",
        });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `Happy Birthday ${person.fullName}!`,
            text: `Happy Birthday ${person.fullName}! — WARBA TRADERS`,
            files: [file],
          });
          return;
        }
      }
    } catch {
      // Fall through to download + WhatsApp
    }
    handleDownloadPng();
    if (person.whatsappWishUrl) {
      window.open(person.whatsappWishUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[3px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-4xl max-h-[92vh] rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#FDF2F3] text-[#7B131E] flex items-center justify-center">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Birthday Greeting Card · {toTitleCase(person.fullName)}
              </h3>
              <p className="text-xs text-slate-500">
                HD 1080×1350 WhatsApp-ready poster — customize theme &amp; message, then download or share.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Live HD Canvas Preview */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="w-full max-w-[360px] rounded-2xl overflow-hidden shadow-xl border border-slate-200 bg-slate-900">
              <canvas
                ref={canvasRef}
                className="w-full h-auto block"
                style={{ aspectRatio: "4 / 5" }}
              />
            </div>
            {rendering && (
              <span className="mt-2 text-[11px] text-slate-400">
                Rendering HD card...
              </span>
            )}
          </div>

          {/* Right: Theme Picker, Custom Message & Actions */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Choose Card Theme
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {THEMES.map((t) => {
                  const active = themeId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setThemeId(t.id)}
                      className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        active
                          ? "border-[#7B131E] bg-[#FDF2F3] ring-2 ring-[#7B131E]/20"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div
                        className="h-5 w-full rounded-md mb-1.5 border border-black/10"
                        style={{
                          background: `linear-gradient(90deg, ${t.bgTop}, ${t.bgMid}, ${t.accent})`,
                        }}
                      />
                      <div className="text-[11px] font-bold text-slate-800 leading-tight">
                        {t.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Birthday Message on Card
              </label>
              <textarea
                rows={4}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 leading-relaxed outline-none focus:border-[#7B131E] resize-none"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Updates the greeting card preview live as you type.
              </p>
            </div>

            <div className="pt-2 space-y-2.5">
              <button
                type="button"
                onClick={handleDownloadPng}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white py-3 px-4 text-xs font-bold shadow-sm transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Download HD Greeting Card (PNG)
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleShareImage()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-3 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Download &amp; Share
                </button>
                {person.whatsappWishUrl && (
                  <a
                    href={person.whatsappWishUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 py-2.5 px-3 text-xs font-semibold transition-colors"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Open WhatsApp Chat
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
