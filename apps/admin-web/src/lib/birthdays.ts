import type { LiveEmployeeRecord, LiveUserRecord } from "./firestore-live";

export interface BirthdayPerson {
  key: string;
  fullName: string;
  roleLabel: "Plumber" | "Employee";
  phone: string;
  photoUrl?: string;
  rawDob: string;
  formattedDob: string;
  birthMonth: number | null; // 0-11
  birthDay: number | null; // 1-31
  birthYear: number | null;
  isToday: boolean;
  daysUntil: number | null; // 0 = today, 1 = tomorrow, ...
  turningAge: number | null;
  whatsappWishUrl: string | null;
}

const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * Parses common DOB formats stored across mobile & web:
 * - "1996-05-15" (ISO YYYY-MM-DD)
 * - "15/05/1996" or "15-05-1996" (DD/MM/YYYY)
 * - "15 May 1996" or "May 15, 1996"
 */
export function parseDobParts(raw: string | undefined): {
  year: number | null;
  month: number;
  day: number;
} | null {
  const s = (raw || "").trim();
  if (!s) return null;
  const lower = s.toLowerCase();
  if (
    lower === "n/a" ||
    lower === "na" ||
    lower === "none" ||
    lower === "not provided" ||
    lower === "-"
  ) {
    return null;
  }

  // 1. ISO YYYY-MM-DD
  const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]) - 1;
    const d = Number(iso[3]);
    if (m >= 0 && m <= 11 && d >= 1 && d <= 31) return { year: y, month: m, day: d };
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (dmy) {
    const d = Number(dmy[1]);
    const m = Number(dmy[2]) - 1;
    let y = Number(dmy[3]);
    if (y < 100) y += y >= 30 ? 1900 : 2000;
    if (m >= 0 && m <= 11 && d >= 1 && d <= 31) return { year: y, month: m, day: d };
  }

  // 3. "15 May 1996" or "15 May"
  const dMonY = s.match(/^(\d{1,2})\s+([A-Za-z]+)(?:,?\s+(\d{4}))?$/);
  if (dMonY) {
    const d = Number(dMonY[1]);
    const m = MONTH_MAP[dMonY[2].toLowerCase()];
    const y = dMonY[3] ? Number(dMonY[3]) : null;
    if (m !== undefined && d >= 1 && d <= 31) return { year: y, month: m, day: d };
  }

  // 4. "May 15, 1996" or "May 15"
  const monDY = s.match(/^([A-Za-z]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?$/);
  if (monDY) {
    const m = MONTH_MAP[monDY[1].toLowerCase()];
    const d = Number(monDY[2]);
    const y = monDY[3] ? Number(monDY[3]) : null;
    if (m !== undefined && d >= 1 && d <= 31) return { year: y, month: m, day: d };
  }

  // 5. Fallback native Date parse
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      year: parsed.getFullYear(),
      month: parsed.getMonth(),
      day: parsed.getDate(),
    };
  }
  return null;
}

function buildWhatsAppWishUrl(phone: string, fullName: string, roleLabel: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const intl = digits.length === 10 ? `91${digits}` : digits;
  const msg = `Happy Birthday ${fullName}! Wishing you a wonderful year ahead filled with health, happiness, and success. — Warm wishes from WARBA TRADERS, Pullaloor (${roleLabel === "Employee" ? "Team WARBA" : "Valued Partner"})`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
}

export function buildBirthdayDirectory(
  users: LiveUserRecord[],
  directoryEmployees: LiveEmployeeRecord[],
  now = new Date()
): BirthdayPerson[] {
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const list: BirthdayPerson[] = [];
  const seenPhones = new Set<string>();

  const makeEntry = (opts: {
    key: string;
    fullName: string;
    roleLabel: "Plumber" | "Employee";
    phone: string;
    photoUrl?: string;
    rawDob?: string;
  }): BirthdayPerson => {
    const parsed = parseDobParts(opts.rawDob);
    if (!parsed) {
      return {
        key: opts.key,
        fullName: opts.fullName,
        roleLabel: opts.roleLabel,
        phone: opts.phone,
        photoUrl: opts.photoUrl,
        rawDob: opts.rawDob || "",
        formattedDob: "Not provided",
        birthMonth: null,
        birthDay: null,
        birthYear: null,
        isToday: false,
        daysUntil: null,
        turningAge: null,
        whatsappWishUrl: buildWhatsAppWishUrl(opts.phone, opts.fullName, opts.roleLabel),
      };
    }

    const thisYearBday = new Date(now.getFullYear(), parsed.month, parsed.day);
    const nextBday =
      thisYearBday.getTime() < todayMidnight.getTime()
        ? new Date(now.getFullYear() + 1, parsed.month, parsed.day)
        : thisYearBday;
    const daysUntil = Math.round(
      (nextBday.getTime() - todayMidnight.getTime()) / (24 * 60 * 60 * 1000)
    );
    const isToday = daysUntil === 0;
    const turningAge =
      parsed.year && parsed.year > 1920 && parsed.year <= now.getFullYear()
        ? nextBday.getFullYear() - parsed.year
        : null;
    const formattedDob = parsed.year
      ? `${String(parsed.day).padStart(2, "0")} ${MONTH_NAMES[parsed.month]} ${parsed.year}`
      : `${String(parsed.day).padStart(2, "0")} ${MONTH_NAMES[parsed.month]}`;

    return {
      key: opts.key,
      fullName: opts.fullName,
      roleLabel: opts.roleLabel,
      phone: opts.phone,
      photoUrl: opts.photoUrl,
      rawDob: opts.rawDob || "",
      formattedDob,
      birthMonth: parsed.month,
      birthDay: parsed.day,
      birthYear: parsed.year,
      isToday,
      daysUntil,
      turningAge,
      whatsappWishUrl: buildWhatsAppWishUrl(opts.phone, opts.fullName, opts.roleLabel),
    };
  };

  for (const u of users) {
    const r = (u.role || "").toLowerCase();
    if (r === "admin" || r === "super_admin") continue;
    const normPhone = (u.mobile || "").replace(/\D/g, "").slice(-10);
    if (normPhone) seenPhones.add(normPhone);
    list.push(
      makeEntry({
        key: `user:${u.uid}`,
        fullName: u.fullName || (r === "marketing_staff" ? "WARBA Employee" : "WARBA Plumber"),
        roleLabel: r === "marketing_staff" ? "Employee" : "Plumber",
        phone: u.mobile || "",
        photoUrl: u.photoUrl,
        rawDob: u.dateOfBirth,
      })
    );
  }

  for (const e of directoryEmployees) {
    const normPhone = (e.phone || "").replace(/\D/g, "").slice(-10);
    if (normPhone && seenPhones.has(normPhone)) continue;
    list.push(
      makeEntry({
        key: `emp:${e.id}`,
        fullName: e.fullName || "WARBA Employee",
        roleLabel: "Employee",
        phone: e.phone || "",
        photoUrl: e.photoUrl,
        rawDob: e.dateOfBirth,
      })
    );
  }

  // Sort: Today first, then soonest upcoming birthday, then missing DOB alphabetically
  return list.sort((a, b) => {
    if (a.daysUntil !== null && b.daysUntil !== null) {
      if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil;
      return a.fullName.localeCompare(b.fullName);
    }
    if (a.daysUntil !== null) return -1;
    if (b.daysUntil !== null) return 1;
    return a.fullName.localeCompare(b.fullName);
  });
}

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export interface BirthdayPopupPref {
  dismissed: boolean;
  remindAfterMs?: number;
}

const POPUP_PREF_PREFIX = "warba_bday_popup_v1_";

export function readBirthdayPopupPref(dateKey = getTodayDateKey()): BirthdayPopupPref {
  if (typeof window === "undefined") return { dismissed: false };
  try {
    const raw = window.localStorage.getItem(`${POPUP_PREF_PREFIX}${dateKey}`);
    if (!raw) return { dismissed: false };
    const parsed = JSON.parse(raw) as Partial<BirthdayPopupPref>;
    return {
      dismissed: Boolean(parsed.dismissed),
      remindAfterMs:
        typeof parsed.remindAfterMs === "number" ? parsed.remindAfterMs : undefined,
    };
  } catch {
    return { dismissed: false };
  }
}

export function saveBirthdayPopupPref(
  pref: BirthdayPopupPref,
  dateKey = getTodayDateKey()
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${POPUP_PREF_PREFIX}${dateKey}`,
      JSON.stringify(pref)
    );
  } catch {
    // Ignore storage quota errors
  }
}
