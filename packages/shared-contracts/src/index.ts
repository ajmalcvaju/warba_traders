import { z } from "zod";

export const SCHEMA_VERSION = 2;

/**
 * Authoritative financial currency helper.
 * All monetary amounts in Firestore and backend calculations MUST be stored as integer paise.
 */
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  return paise / 100;
}

export function formatINRFromPaise(paise: number, showDecimals = true): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rupees);
}

/**
 * Default loyalty reward calculation: ₹100 eligible purchase = ₹1 cash reward (1% = 100 bps).
 * Uses integer math on paise to prevent floating-point drift.
 */
export function calculateRewardPaise(
  eligibleAmountPaise: number,
  rewardBasisPoints = 100
): number {
  if (eligibleAmountPaise <= 0 || rewardBasisPoints <= 0) return 0;
  return Math.floor((eligibleAmountPaise * rewardBasisPoints) / 10000);
}

/**
 * Canonical invoice identity key preventing duplicate claims even if re-uploaded
 * by another user, cropped, rotated, renamed, or recompressed.
 */
export function buildCanonicalInvoiceKey(params: {
  gstin?: string;
  financialYear: string;
  series?: string;
  billNumber: string;
}): string {
  const gstin = (params.gstin ?? "32AADFW7214K1Z5").trim().toUpperCase();
  const fy = params.financialYear.trim().toUpperCase();
  const series = (params.series ?? "EST").trim().toUpperCase();
  const normalizedBill = params.billNumber.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return `${gstin}__${fy}__${series}__${normalizedBill}`;
}

export interface ParsedWarbaEstimate {
  documentType: "ESTIMATE" | "TAX_INVOICE" | "UNKNOWN";
  billNumber: string | null;
  billDateRaw: string | null; // DD/MM/YYYY as printed
  billDateIso: string | null; // YYYY-MM-DD normalized
  financialYear: string | null; // e.g. FY2026-27
  salesman: string | null;
  customerLabel: string | null;
  totalAmountPaise: number | null;
  totalDiscountPaise: number | null;
  billAmountPaise: number | null;
  gstin: string | null;
  isContinuedPage: boolean;
  warnings: string[];
}

function parseAmountToPaise(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[₹,\s]/g, "");
  const num = Number.parseFloat(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100);
}

/**
 * Deterministic parser calibrated against the 6 supplied real WARBA TRADERS
 * ESTIMATE invoices (Bill Nos 32198, 32292, 32310, 32468 p1/p2, 32477).
 * Note: Real ESTIMATE slips do NOT print a WARBA TRADERS header or GSTIN, so
 * this parser emits an explicit manual-verification warning whenever merchant
 * identity is absent.
 */
export function parseWarbaEstimateText(rawText: string): ParsedWarbaEstimate {
  const text = rawText.replace(/\r/g, "");
  const warnings: string[] = [];

  const isEstimate = /\bESTIMATE\b/i.test(text);
  const isTaxInvoice = /\bTAX\s+INVOICE\b/i.test(text);
  const documentType = isEstimate
    ? "ESTIMATE"
    : isTaxInvoice
      ? "TAX_INVOICE"
      : "UNKNOWN";

  const billNoMatch = text.match(/Bill\s*No\s*[:\-]?\s*([A-Z0-9\/\-]{3,20})/i);
  const billNumber = billNoMatch?.[1]?.trim() ?? null;

  const dateMatch = text.match(/Bill\s*Date\s*[:\-]?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i)
    ?? text.match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
  const billDateRaw = dateMatch?.[1] ?? null;

  let billDateIso: string | null = null;
  let financialYear: string | null = null;
  if (billDateRaw) {
    const parts = billDateRaw.split(/[\/\-]/);
    if (parts.length === 3) {
      const dd = Number(parts[0]);
      const mm = Number(parts[1]);
      const yyyy = Number(parts[2]);
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12 && yyyy >= 2020) {
        billDateIso = `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
        const fyStart = mm >= 4 ? yyyy : yyyy - 1;
        financialYear = `FY${fyStart}-${String((fyStart + 1) % 100).padStart(2, "0")}`;
      }
    }
  }

  const salesmanMatch = text.match(/Sales\s*Man\s*[:\-]?\s*([A-Za-z][A-Za-z\s.]{1,30})/i);
  const salesman = salesmanMatch?.[1]?.split("\n")[0]?.trim() ?? null;

  const customerMatch = text.match(/Name\s*&\s*Address[.\s]*\n([^\n]+)/i);
  const customerLabel = customerMatch?.[1]?.trim() ?? null;

  const totalAmtMatch = text.match(/Total\s*Amount[^\d]*([\d,]+\.\d{2})/i);
  const totalDiscMatch = text.match(/Total\s*Discount[^\d]*([\d,]+\.\d{2})/i);
  const billAmtMatch = text.match(/Bill\s*Amount[^\d]*([\d,]+\.\d{2})/i);
  const gstinMatch = text.match(/\b(\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z])\b/);

  const isContinuedPage = /Continued\.\.\./i.test(text);

  const totalAmountPaise = parseAmountToPaise(totalAmtMatch?.[1]);
  const totalDiscountPaise = parseAmountToPaise(totalDiscMatch?.[1]);
  const billAmountPaise = parseAmountToPaise(billAmtMatch?.[1]);
  const gstin = gstinMatch?.[1] ?? null;

  if (!gstin) {
    warnings.push(
      "No printed GSTIN or WARBA TRADERS header detected (standard ESTIMATE slip) — manual administrator verification required."
    );
  }
  if (isContinuedPage && billAmountPaise === null) {
    warnings.push(
      "Multi-page ESTIMATE detected ('Continued...'). Please also attach the final summary page showing Bill Amount."
    );
  }
  if (!billNumber) warnings.push("Bill No not detected — manual entry required.");
  if (billAmountPaise === null) warnings.push("Bill Amount not detected — manual verification required.");

  return {
    documentType,
    billNumber,
    billDateRaw,
    billDateIso,
    financialYear,
    salesman,
    customerLabel,
    totalAmountPaise,
    totalDiscountPaise,
    billAmountPaise,
    gstin,
    isContinuedPage,
    warnings,
  };
}

export const CardTypeSchema = z.enum(["plumber_privilege", "employee_id"]);
export type CardType = z.infer<typeof CardTypeSchema>;

export const CardStatusSchema = z.enum([
  "awaiting_issuance",
  "active",
  "expired",
  "revoked",
  "inactive",
]);
export type CardStatus = z.infer<typeof CardStatusSchema>;

export const UserRoleSchema = z.enum(["customer", "plumber"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const AccountStatusSchema = z.enum([
  "pending_approval",
  "approved",
  "rejected",
  "suspended",
]);
export type AccountStatus = z.infer<typeof AccountStatusSchema>;

export const AdminRoleSchema = z.enum([
  "super_admin",
  "verification_manager",
  "accounts_payouts",
  "catalogue_editor",
]);
export type AdminRole = z.infer<typeof AdminRoleSchema>;

export const DepartmentSlugSchema = z.enum([
  "plumbing",
  "electrical",
  "sanitary",
  "hardware",
  "lighting",
  "paints",
  "tools",
]);
export type DepartmentSlug = z.infer<typeof DepartmentSlugSchema>;

export const InvoiceStatusSchema = z.enum([
  "submitted",
  "pending_verification",
  "under_review",
  "reupload_required",
  "approved",
  "reward_credited",
  "rejected",
  "duplicate_detected",
  "reversed",
]);
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>;

export const RedemptionStatusSchema = z.enum([
  "pending",
  "approved",
  "processing",
  "completed",
  "rejected",
  "failed",
  "cancelled",
]);
export type RedemptionStatus = z.infer<typeof RedemptionStatusSchema>;

export const PayoutChannelSchema = z.enum([
  "upi",
  "bank_transfer",
  "cash_at_store",
]);
export type PayoutChannel = z.infer<typeof PayoutChannelSchema>;

export const IssueDigitalCardInputSchema = z.object({
  cardType: CardTypeSchema,
  subjectId: z.string().min(2),
  fullName: z.string().min(2).max(120),
  designation: z.string().min(2).max(80),
  department: z.string().max(80).optional(),
  dateOfBirth: z.string(),
  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
  issuedOn: z.string(),
  validTill: z.string(),
  publicPhotoUrl: z.string().optional(),
  mobileNumber: z.string().optional(),
});
export type IssueDigitalCardInput = z.infer<typeof IssueDigitalCardInputSchema>;

/**
 * Exact 11 Product Range items from the supplied vertical ID card back design.
 */
export const WARBA_ID_CARD_PRODUCT_RANGE = [
  { key: "electrical", label: "Electrical", tone: "red" },
  { key: "lighting", label: "Lighting", tone: "red" },
  { key: "paint", label: "Paint, Putty, Tile gum", tone: "red" },
  { key: "plumbing", label: "Plumbing", tone: "dark" },
  { key: "water_tank", label: "Water tank", tone: "dark" },
  { key: "sanitary", label: "Sanitary", tone: "dark" },
  { key: "cp_fittings", label: "CP fittings", tone: "dark" },
  { key: "hardware", label: "Hardware", tone: "dark" },
  { key: "locks", label: "Locks", tone: "dark" },
  { key: "tools", label: "Tools", tone: "dark" },
  { key: "hand_tools", label: "Hand tools", tone: "dark" },
] as const;

export const WARBA_OFFICIAL_BRAND = {
  name: "WARBA TRADERS",
  tagline: "Build Better. Earn More.",
  // Confirmed official store address (Visiting Card standard)
  addressVisitingCard: "Muttanchery Road, Pullaloor, Calicut",
  addressIdCard: "Muttanchery Road, Pullaloor, Calicut",
  gstin: "32AADFW7214K1Z5",
  primaryPhone: "+91 9746 22 33 11",
  landline: "0495 2966 291",
  idCardPhones: "8089983111 | 8714053111",
  email: "warbatraders@gmail.com",
  whatsappPrimary: "919746223311",
  memberIdPrefix: "WT-PLB-",
  employeeIdPrefix: "WT-EMP-",
  departmentPhones: {
    hardware: "+91 8089 983 111",
    electrical: "+91 8714 053111",
    paints: "+91 8891 238 111",
    plumbing: "+91 9746 22 33 11",
    sanitary: "+91 9746 22 33 11",
    lighting: "+91 9746 22 33 11",
    tools: "+91 9746 22 33 11",
  },
  storeHours: "9 AM – 8 PM",
} as const;
