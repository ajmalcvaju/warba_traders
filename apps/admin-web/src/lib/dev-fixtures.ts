/**
 * DEVELOPMENT-ONLY FICTIONAL SAMPLE DATA (Phase 1)
 * -----------------------------------------------------------------------------
 * Clearly separated from production Firestore data. Never import these fixtures
 * into production databases or present them as genuine verified transactions.
 */

export const IS_DEVELOPMENT_FIXTURE_DATA = true as const;

export const OFFICIAL_STORE = {
  name: "WARBA TRADERS",
  tagline: "Build Better. Earn More.",
  address: "Muttanchery Road, Pullaloor, Calicut",
  gstin: "32AADFW7214K1Z5",
  primaryPhone: "+91 9746 22 33 11",
  landline: "0495 2966 291",
  email: "warbatraders@gmail.com",
  storeHours: "9 AM – 8 PM",
  departments: [
    { slug: "plumbing", name: "Plumbing", count: 124, phone: "+91 9746 22 33 11", accent: "#0891B2", soft: "#ECFEFF" },
    { slug: "electrical", name: "Electrical", count: 96, phone: "+91 8714 053111", accent: "#EA580C", soft: "#FFF7ED" },
    { slug: "sanitary", name: "Sanitary", count: 78, phone: "+91 9746 22 33 11", accent: "#2563EB", soft: "#EFF6FF" },
    { slug: "hardware", name: "Hardware", count: 142, phone: "+91 8089 983 111", accent: "#BE123C", soft: "#FFF1F2" },
    { slug: "lighting", name: "Lighting", count: 64, phone: "+91 9746 22 33 11", accent: "#7C3AED", soft: "#F5F3FF" },
    { slug: "paints", name: "Paints", count: 58, phone: "+91 8891 238 111", accent: "#059669", soft: "#ECFDF5" },
    { slug: "tools", name: "Power & Hand Tools", count: 49, phone: "+91 9746 22 33 11", accent: "#CA8A04", soft: "#FEFCE8" },
  ],
} as const;

export const DEV_DASHBOARD_METRICS = {
  pendingUserApprovals: 14,
  pendingPurchaseBills: 23,
  cashRedemptionRequests: 9,
  duplicateBillAlerts: 3,
  verifiedPurchaseVolumePaise: 487245000, // ₹48,72,450.00
  verifiedBillsThisMonth: 342,
  volumeGrowthPct: 14.2,
  activeTotalUsers: 1284,
  activePlumbers: 842,
  activeCustomers: 442,
  newUsersThisMonth: 68,
  loyaltyRewardsIssuedPaise: 4872450, // ₹48,724.50
  cashRedeemedPaise: 31280000, // ₹3,12,800.00
  pendingManualTransferPaise: 1845000, // ₹18,450.00
  payoutCount: 186,
  activeEmployees: 28,
  qrVerifiedEmployees: 26,
  expiringIdCards: 2,
};

export const DEV_MONTHLY_TREND = [
  { month: "Jul", volumeLakhs: 32.4, rewardsThousands: 32.4 },
  { month: "Aug", volumeLakhs: 35.8, rewardsThousands: 35.8 },
  { month: "Sep", volumeLakhs: 30.9, rewardsThousands: 30.9 },
  { month: "Oct", volumeLakhs: 39.2, rewardsThousands: 39.2 },
  { month: "Nov", volumeLakhs: 43.1, rewardsThousands: 43.1 },
  { month: "Dec", volumeLakhs: 48.7, rewardsThousands: 48.7 },
];

export const DEV_TOP_CATEGORIES = [
  { name: "Plumbing & Sanitary", share: 38, color: "#7B131E" },
  { name: "Paints & Coatings", share: 26, color: "#2563EB" },
  { name: "Electrical & Lighting", share: 22, color: "#D4A351" },
  { name: "Hardware & Power Tools", share: 14, color: "#059669" },
];

export interface DevApplicant {
  id: string;
  regCode: string;
  name: string;
  phone: string;
  role: "Plumber" | "Customer";
  location: string;
  serviceArea: string;
  experience: string;
  referredBy: string;
  submittedAgo: string;
  otpVerified: boolean;
  remarks: string;
}

export const DEV_PENDING_APPLICANTS: DevApplicant[] = [
  {
    id: "app-1",
    regCode: "#REG-4092",
    name: "Suhail Rahman",
    phone: "+91 98471 54321",
    role: "Plumber",
    location: "Kunnamangalam, Calicut",
    serviceArea: "Kunnamangalam",
    experience: "6 Years · Sanitary & Pipes",
    referredBy: "Mohammed Ameen (Staff)",
    submittedAgo: "12 mins ago",
    otpVerified: true,
    remarks: "Confirmed local plumber reference with Pullaloor counter staff.",
  },
  {
    id: "app-2",
    regCode: "#REG-4091",
    name: "Niyas Koya",
    phone: "+91 97463 22109",
    role: "Plumber",
    location: "Pullaloor, Calicut",
    serviceArea: "Pullaloor & Koduvally",
    experience: "9 Years · Commercial Plumbing",
    referredBy: "Walk-in Store Registration",
    submittedAgo: "48 mins ago",
    otpVerified: true,
    remarks: "Regular buyer of Astral CPVC & Jaquar fixtures.",
  },
  {
    id: "app-3",
    regCode: "#REG-4090",
    name: "Amina Majeed",
    phone: "+91 94478 65400",
    role: "Customer",
    location: "Koduvally, Calicut",
    serviceArea: "Koduvally",
    experience: "Home Renovation Customer",
    referredBy: "Self Registered",
    submittedAgo: "2 hours ago",
    otpVerified: true,
    remarks: "New residential construction project.",
  },
  {
    id: "app-4",
    regCode: "#REG-4089",
    name: "Vineesh P.",
    phone: "+91 99470 31892",
    role: "Plumber",
    location: "Narikkuni, Calicut",
    serviceArea: "Narikkuni",
    experience: "4 Years · Residential Plumbing",
    referredBy: "Faisal P. (Plumber)",
    submittedAgo: "4 hours ago",
    otpVerified: true,
    remarks: "Pending phone confirmation.",
  },
];

export interface DevDirectoryUser {
  id: string;
  name: string;
  phone: string;
  role: "Plumber" | "Customer";
  walletPaise: number;
  lifetimeEarnedPaise: number;
  redeemedPaise: number;
  verifiedBills: number;
  totalPurchasesPaise: number;
  status: "Active" | "Suspended";
  joinedAt: string;
  upiId: string;
  bankMasked: string;
}

export const DEV_DIRECTORY_USERS: DevDirectoryUser[] = [
  {
    id: "usr-1",
    name: "Mohammed Nishad",
    phone: "+91 98470 11223",
    role: "Plumber",
    walletPaise: 232850,
    lifetimeEarnedPaise: 582850,
    redeemedPaise: 350000,
    verifiedBills: 28,
    totalPurchasesPaise: 58285000,
    status: "Active",
    joinedAt: "14 Aug 2025",
    upiId: "nishad@okicici",
    bankMasked: "Federal Bank •••• 4821",
  },
  {
    id: "usr-2",
    name: "Faisal P.",
    phone: "+91 98470 77812",
    role: "Plumber",
    walletPaise: 342000,
    lifetimeEarnedPaise: 792000,
    redeemedPaise: 450000,
    verifiedBills: 34,
    totalPurchasesPaise: 79200000,
    status: "Active",
    joinedAt: "02 Jun 2025",
    upiId: "faisal@okaxis",
    bankMasked: "Federal Bank •••• 4821",
  },
  {
    id: "usr-3",
    name: "Shafeek Traders",
    phone: "+91 94471 33410",
    role: "Customer",
    walletPaise: 212000,
    lifetimeEarnedPaise: 412000,
    redeemedPaise: 200000,
    verifiedBills: 16,
    totalPurchasesPaise: 41200000,
    status: "Active",
    joinedAt: "19 Sep 2025",
    upiId: "shafeek@oksbi",
    bankMasked: "SBI Pullaloor •••• 9104",
  },
  {
    id: "usr-4",
    name: "Abdul Latheef",
    phone: "+91 97452 88901",
    role: "Plumber",
    walletPaise: 84000,
    lifetimeEarnedPaise: 184000,
    redeemedPaise: 100000,
    verifiedBills: 9,
    totalPurchasesPaise: 18400000,
    status: "Suspended",
    joinedAt: "11 Oct 2025",
    upiId: "latheef@okhdfcbank",
    bankMasked: "Canara Bank •••• 3319",
  },
];

export interface DevProduct {
  id: string;
  sku: string;
  name: string;
  department: "Plumbing" | "Paints" | "Lighting" | "Sanitary" | "Hardware & Tools" | "Electrical";
  brand: string;
  subtitle: string;
  mrpPaise: number;
  offerPricePaise?: number;
  enquiries: number;
  status: "Published" | "Draft";
  inStock: boolean;
  accent: string;
  specs: Record<string, string>;
}

export const DEV_PRODUCTS: DevProduct[] = [
  {
    id: "prd-1",
    sku: "WT-PLB-104",
    name: 'Heavy Duty Brass Ball Valve (1")',
    department: "Plumbing",
    brand: "Zoloto",
    subtitle: "Forged Brass · IS 6912",
    mrpPaise: 80000,
    offerPricePaise: 68000,
    enquiries: 142,
    status: "Published",
    inStock: true,
    accent: "#0891B2",
    specs: {
      "Body Material": "Forged Brass (IS 6912)",
      "Nominal Size": "25 mm (1 Inch)",
      "Pressure Rating": "PN 25 (25 Bar)",
      "End Connection": "Female BSP Parallel",
    },
  },
  {
    id: "prd-2",
    sku: "WT-PNT-209",
    name: "Royale Luxury Emulsion (20L)",
    department: "Paints",
    brand: "Asian Paints",
    subtitle: "Matt Finish · Anti-Fungal",
    mrpPaise: 845000,
    enquiries: 96,
    status: "Published",
    inStock: true,
    accent: "#059669",
    specs: {
      "Pack Size": "20 Litres",
      "Finish": "Teflon Surface Matt",
      "Coverage": "130–150 sq.ft / L",
      "Dry Time": "30 Minutes",
    },
  },
  {
    id: "prd-3",
    sku: "WT-LGT-312",
    name: "Slim LED Panel Light (18W)",
    department: "Lighting",
    brand: "Philips",
    subtitle: "6500K Cool White",
    mrpPaise: 54000,
    offerPricePaise: 49500,
    enquiries: 78,
    status: "Published",
    inStock: true,
    accent: "#7C3AED",
    specs: {
      "Wattage": "18W LED",
      "Color Temp": "6500K Cool Daylight",
      "Cutout": "205 mm Round",
      "Warranty": "2 Years",
    },
  },
  {
    id: "prd-4",
    sku: "WT-SAN-418",
    name: "Single Lever Basin Mixer",
    department: "Sanitary",
    brand: "Jaquar",
    subtitle: "Chrome Finish · Brass Body",
    mrpPaise: 322500,
    enquiries: 119,
    status: "Published",
    inStock: true,
    accent: "#2563EB",
    specs: {
      "Finish": "Mirror Chrome",
      "Cartridge": "35 mm Ceramic Disc",
      "Mounting": "Deck Mounted",
      "Warranty": "10 Years",
    },
  },
  {
    id: "prd-5",
    sku: "WT-TLS-502",
    name: "Rotary Hammer Drill (800W)",
    department: "Hardware & Tools",
    brand: "Bosch",
    subtitle: "SDS-Plus · Heavy Duty",
    mrpPaise: 589000,
    enquiries: 34,
    status: "Draft",
    inStock: true,
    accent: "#CA8A04",
    specs: {
      "Input Power": "800W",
      "Chuck Type": "SDS-Plus",
      "Impact Energy": "2.7 J",
      "Weight": "2.8 kg",
    },
  },
];

export const DEV_BANNERS = [
  {
    id: "bnr-1",
    title: "Year-End Contractor & Plumber Fest",
    target: "Plumbing & Sanitary",
    schedule: "01 Dec – 31 Dec 2026",
    status: "Live" as const,
    gradient: "from-indigo-700 via-purple-700 to-rose-700",
  },
  {
    id: "bnr-2",
    title: "Asian Paints Exterior Protection",
    target: "Paints",
    schedule: "10 Dec – 25 Dec 2026",
    status: "Live" as const,
    gradient: "from-emerald-700 via-teal-700 to-cyan-700",
  },
  {
    id: "bnr-3",
    title: "Philips Architectural LED Range",
    target: "Lighting",
    schedule: "Scheduled 20 Dec 2026",
    status: "Scheduled" as const,
    gradient: "from-amber-600 via-orange-600 to-rose-700",
  },
];

export const DEV_HOME_SECTIONS = [
  { id: "sec-1", order: 1, title: "Loyalty Wallet & Bill Upload Quick Card", visible: true },
  { id: "sec-2", order: 2, title: "Promotional Hero Carousel", visible: true },
  { id: "sec-3", order: 3, title: "Shop by Department (7 Categories)", visible: true },
  { id: "sec-4", order: 4, title: "Featured Plumber & Contractor Picks", visible: true },
];

export const DEV_INVOICE_QUEUE = [
  {
    id: "inv-1",
    invoiceNo: "WT-26-8841",
    userName: "Mohammed Nishad",
    userRole: "Plumber",
    userPhone: "+91 98470 11223",
    uploadedAt: "14 Dec 2026, 05:42 PM",
    purchaseDate: "14 Dec 2026",
    ocrConfidence: 99.4,
    amountPaise: 1485000, // ₹14,850.00
    rewardPaise: 14850, // ₹148.50
    currentWalletPaise: 218000,
    gstin: "32AADFW7214K1Z5",
    status: "Pending Review" as const,
    lineItems: [
      { label: 'CPVC Pipe 1" × 10', amountPaise: 420000 },
      { label: "Jaquar Basin Mixer", amountPaise: 645000 },
      { label: 'Brass Ball Valve 1" × 6', amountPaise: 420000 },
    ],
  },
  {
    id: "inv-2",
    invoiceNo: "WT-26-8839",
    userName: "Abdul Latheef",
    userRole: "Plumber",
    userPhone: "+91 97452 88901",
    uploadedAt: "13 Dec 2026, 03:18 PM",
    purchaseDate: "13 Dec 2026",
    ocrConfidence: 98.1,
    amountPaise: 820000,
    rewardPaise: 8200,
    currentWalletPaise: 84000,
    gstin: "32AADFW7214K1Z5",
    status: "Duplicate Alert" as const,
    lineItems: [
      { label: "Astral Solvent Cement 500ml × 4", amountPaise: 240000 },
      { label: "PVC Elbow & Tee Assorted", amountPaise: 580000 },
    ],
  },
  {
    id: "inv-3",
    invoiceNo: "WT-26-8834",
    userName: "Shafeek Traders",
    userRole: "Customer",
    userPhone: "+91 94471 33410",
    uploadedAt: "13 Dec 2026, 11:05 AM",
    purchaseDate: "13 Dec 2026",
    ocrConfidence: 100,
    amountPaise: 2240000,
    rewardPaise: 22400,
    currentWalletPaise: 212000,
    gstin: "32AADFW7214K1Z5",
    status: "Verified" as const,
    lineItems: [
      { label: "Asian Paints Royale 20L × 2", amountPaise: 1690000 },
      { label: "Exterior Primer 10L", amountPaise: 550000 },
    ],
  },
];

export const DEV_DUPLICATE_ALERTS = [
  {
    invoiceNo: "WT-26-8839",
    submittedBy: "Abdul Latheef (Plumber)",
    reason: "Duplicate Image Hash",
    severity: "danger" as const,
    originalClaim: "Credited 13 Dec 2026 (+₹82.00)",
    actionLabel: "Reject & Warn",
  },
  {
    invoiceNo: "WT-26-8812",
    submittedBy: "Niyas Koya (Plumber)",
    reason: "Duplicate Bill No",
    severity: "danger" as const,
    originalClaim: "Credited 11 Dec 2026 (+₹114.00)",
    actionLabel: "Reject & Warn",
  },
  {
    invoiceNo: "WT-26-8804",
    submittedBy: "Amina Majeed (Customer)",
    reason: "Blurry OCR (42%)",
    severity: "warning" as const,
    originalClaim: "Amount unreadable",
    actionLabel: "Request Re-upload",
  },
];

export const DEV_BILLING_RECORDS = [
  { billNo: "WT-26-8841", date: "14 Dec 2026", mobile: "+91 98470 11223", amountPaise: 1485000, status: "Matched · In Review" as const },
  { billNo: "WT-26-8840", date: "14 Dec 2026", mobile: "+91 97461 28455", amountPaise: 612000, status: "Awaiting App Upload" as const },
  { billNo: "WT-26-8839", date: "13 Dec 2026", mobile: "+91 97452 88901", amountPaise: 820000, status: "Duplicate Attempted" as const },
  { billNo: "WT-26-8834", date: "13 Dec 2026", mobile: "+91 94471 33410", amountPaise: 2240000, status: "Verified & Credited" as const },
];

export const DEV_WALLET_LEDGER = [
  { id: "led-1", title: "Bill Verified: WT-26-8841", meta: "14 Dec 2026 · 1% on ₹14,850.00", amountPaise: 14850, positive: true },
  { id: "led-2", title: "Manual Cash Payout (#RED-0392)", meta: "08 Dec 2026 · UPI UTR 4342190081", amountPaise: -100000, positive: false },
  { id: "led-3", title: "Bill Verified: WT-26-8710", meta: "02 Dec 2026 · 1% on ₹19,400.00", amountPaise: 19400, positive: true },
];

export const DEV_REDEMPTION_REQUEST = {
  id: "RED-2026-0419",
  userName: "Faisal P.",
  userRole: "Plumber",
  phone: "+91 98470 77812",
  availableBalancePaise: 342000,
  requestedPayoutPaise: 150000,
  remainingBalancePaise: 192000,
  preferredMethod: "UPI Transfer",
  upiMasked: "fai***@okaxis",
  upiFull: "faisal.plumber@okaxis",
  backupBank: "Federal Bank · •••• 4821",
  defaultUtr: "435019284712",
  defaultRemarks: "Verified wallet ledger (12 approved bills). Transferred ₹1,500.00 via business UPI.",
};

export interface DevEmployee {
  id: string;
  code: string;
  fullName: string;
  designation: string;
  department: string;
  bloodGroup: string;
  branch: string;
  validUntil: string;
  cardStatus: "QR Active" | "Pending Print" | "Revoked";
  employmentStatus: "Active" | "Inactive";
  qrToken: string;
  totalScans: number;
  lastVerified: string;
}

export const DEV_EMPLOYEES: DevEmployee[] = [
  {
    id: "emp-1",
    code: "WT-EMP-0024",
    fullName: "Mohammed Ameen",
    designation: "Sales Executive",
    department: "Sales Department",
    bloodGroup: "O+",
    branch: "Pullaloor, Calicut",
    validUntil: "31 Dec 2028",
    cardStatus: "QR Active",
    employmentStatus: "Active",
    qrToken: "WT-EMP-0024",
    totalScans: 47,
    lastVerified: "Today, 09:15 AM",
  },
  {
    id: "emp-2",
    code: "WT-EMP-0018",
    fullName: "Fathima Z.",
    designation: "Billing Executive",
    department: "Accounts Department",
    bloodGroup: "B+",
    branch: "Pullaloor, Calicut",
    validUntil: "31 Dec 2028",
    cardStatus: "QR Active",
    employmentStatus: "Active",
    qrToken: "WT-EMP-0018",
    totalScans: 19,
    lastVerified: "Yesterday, 04:40 PM",
  },
  {
    id: "emp-3",
    code: "WT-EMP-0031",
    fullName: "Salman K.",
    designation: "Delivery Coordinator",
    department: "Logistics Department",
    bloodGroup: "A+",
    branch: "Pullaloor, Calicut",
    validUntil: "31 Dec 2028",
    cardStatus: "Pending Print",
    employmentStatus: "Active",
    qrToken: "WT-EMP-0031",
    totalScans: 0,
    lastVerified: "Never",
  },
  {
    id: "emp-4",
    code: "WT-EMP-0019",
    fullName: "Former Staff Record",
    designation: "Field Representative",
    department: "Sales Department",
    bloodGroup: "O+",
    branch: "Pullaloor, Calicut",
    validUntil: "10 Dec 2026",
    cardStatus: "Revoked",
    employmentStatus: "Inactive",
    qrToken: "WT-EMP-0019",
    totalScans: 12,
    lastVerified: "Deactivated 10 Dec 2026",
  },
];

export const DEV_RBAC_MATRIX = [
  { permission: "Approve Customer / Plumber Registrations", superAdmin: true, verification: true, accounts: false, catalogue: false },
  { permission: "Verify OCR Purchase Bills & Issue 1% Rewards", superAdmin: true, verification: true, accounts: true, catalogue: false },
  { permission: "Record Manual Cash Redemptions", superAdmin: true, verification: false, accounts: true, catalogue: false },
  { permission: "Manage Catalogue & Home Banners", superAdmin: true, verification: false, accounts: false, catalogue: true },
  { permission: "Manage Staff ID Cards & System Settings", superAdmin: true, verification: false, accounts: false, catalogue: false },
];

export const DEV_AUDIT_LOGS = [
  {
    timestamp: "15 Dec 2026, 11:46 AM",
    actor: "Rashid K. (Super Admin)",
    event: "Recorded manual UPI payout (₹1,500.00)",
    target: "#RED-2026-0419",
    status: "Logged" as const,
  },
  {
    timestamp: "15 Dec 2026, 10:12 AM",
    actor: "Haseeb M. (Verification)",
    event: "Flagged duplicate invoice image hash",
    target: "WT-26-8839",
    status: "Alert" as const,
  },
  {
    timestamp: "14 Dec 2026, 04:30 PM",
    actor: "Rashid K. (Super Admin)",
    event: "Issued Corporate Digital ID Card & QR",
    target: "WT-EMP-0024",
    status: "Logged" as const,
  },
  {
    timestamp: "14 Dec 2026, 01:15 PM",
    actor: "Rashid K. (Super Admin)",
    event: "Approved Plumber registration #REG-4088",
    target: "Mohammed Nishad",
    status: "Logged" as const,
  },
];
