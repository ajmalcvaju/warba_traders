import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocFromCache,
  getDocs,
  getDocsFromCache,
  getDocsFromServer,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Query,
  type DocumentData,
} from "firebase/firestore";
import { getFirebaseClient } from "./firebase";

type Unsubscribe = () => void;

interface SharedCacheEntry<T = unknown> {
  data?: T[];
  updatedAt: number;
  inFlight?: Promise<T[] | null>;
  listeners: Set<(rows: T[]) => void>;
  timer?: ReturnType<typeof setInterval>;
  runner?: () => Promise<T[] | null>;
}

const sharedQueryCache = new Map<string, SharedCacheEntry<unknown>>();
let cachedBusinessSettings: { data: LiveBusinessSettings | null; updatedAt: number } | null =
  null;

function getOrCreateEntry<T>(key: string): SharedCacheEntry<T> {
  let entry = sharedQueryCache.get(key) as SharedCacheEntry<T> | undefined;
  if (!entry) {
    entry = {
      updatedAt: 0,
      listeners: new Set(),
    };
    sharedQueryCache.set(key, entry as SharedCacheEntry<unknown>);
  }
  return entry;
}

/**
 * Immediately re-fetches cached collections from Firestore and broadcasts
 * fresh rows to every mounted subscriber (dashboard, sidebar, tables).
 */
export function invalidateLiveCache(...keys: string[]): void {
  for (const key of keys) {
    const entry = sharedQueryCache.get(key);
    if (!entry) continue;
    entry.updatedAt = 0;
    if (entry.runner && entry.listeners.size > 0) {
      void entry.runner();
    }
  }
}

export function invalidateAllLiveCaches(): void {
  for (const entry of sharedQueryCache.values()) {
    entry.updatedAt = 0;
    if (entry.runner && entry.listeners.size > 0) {
      void entry.runner();
    }
  }
}

/**
 * High-speed Stale-While-Revalidate + Cache-First IndexedDB + Deduplicated Poller:
 * 1. Emits warm in-memory cache synchronously (0 ms) on route switches.
 * 2. On cold reload, reads IndexedDB local cache first (<15 ms) before network sync.
 * 3. Deduplicates concurrent queries across Sidebar + Page into ONE Firestore read.
 * 4. Pauses background polling when browser tab is hidden; refreshes on focus.
 */
function pollQuery<T>(
  cacheKey: string,
  buildQuery: () => Query<DocumentData> | null,
  mapDoc: (id: string, data: DocumentData) => T,
  onData: (rows: T[]) => void,
  filterRows?: (rows: T[]) => T[],
  intervalMs = 6000
): Unsubscribe {
  const entry = getOrCreateEntry<T>(cacheKey);
  let cancelled = false;

  const deliver = (rows: T[]) => {
    if (!cancelled) onData(rows);
  };

  entry.listeners.add(deliver);

  // 1. Instant 0ms emit if warm in-memory data already exists
  if (entry.data !== undefined) {
    deliver(entry.data);
  }

  const runNetworkFetch = async (force = false): Promise<T[] | null> => {
    const q = buildQuery();
    if (!q) return null;

    if (!force && entry.data !== undefined && Date.now() - entry.updatedAt < 1500) {
      return entry.data;
    }

    if (entry.inFlight) return entry.inFlight;

    const promise = (async () => {
      try {
        // 2. If memory cache is cold, read IndexedDB first for instant <15ms paint
        if (entry.data === undefined) {
          try {
            const cachedSnap = await getDocsFromCache(q);
            if (!cachedSnap.empty) {
              let cachedRows = cachedSnap.docs.map((d) => mapDoc(d.id, d.data()));
              if (filterRows) cachedRows = filterRows(cachedRows);
              entry.data = cachedRows;
              entry.listeners.forEach((fn) => fn(cachedRows));
            }
          } catch {
            // IndexedDB cache miss — proceed straight to server fetch
          }
        }

        // 3. Authoritative Firestore SERVER sync (never blocked by stale IndexedDB)
        let snap;
        try {
          snap = await getDocsFromServer(q);
        } catch {
          snap = await getDocs(q);
        }
        let rows = snap.docs.map((d) => mapDoc(d.id, d.data()));
        if (filterRows) rows = filterRows(rows);
        entry.data = rows;
        entry.updatedAt = Date.now();
        entry.listeners.forEach((fn) => fn(rows));
        return rows;
      } catch {
        if (entry.data === undefined) {
          entry.listeners.forEach((fn) => fn([]));
        }
        return null;
      } finally {
        entry.inFlight = undefined;
      }
    })();

    entry.inFlight = promise;
    return promise;
  };

  entry.runner = () => runNetworkFetch(true);

  void runNetworkFetch(false);

  if (!entry.timer) {
    entry.timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      if (entry.listeners.size === 0) return;
      void runNetworkFetch(true);
    }, intervalMs);
  }

  const onVisibilityChange = () => {
    if (typeof document !== "undefined" && !document.hidden) {
      void runNetworkFetch(false);
    }
  };
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  return () => {
    cancelled = true;
    entry.listeners.delete(deliver);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
    if (entry.listeners.size === 0 && entry.timer) {
      clearInterval(entry.timer);
      entry.timer = undefined;
    }
  };
}

export interface WelcomeBonusHistoryEntry {
  enabled: boolean;
  amountRupees: number;
  changedAtMs: number;
}

export interface LiveBusinessSettings {
  storeName: string;
  storeAddress: string;
  idCardAddress: string;
  gstin: string;
  primaryPhone: string;
  landline: string;
  idCardPhones: string;
  email: string;
  memberIdPrefix: string;
  employeeIdPrefix: string;
  rewardRateBps: number;
  rewardBasis: string;
  estimateManualVerificationRequired: boolean;
  verifyBaseUrl?: string;
  plumberWelcomeBonusEnabled?: boolean;
  plumberWelcomeBonusRupees?: number;
  plumberWelcomeBonusHistory?: WelcomeBonusHistoryEntry[];
}

export interface LiveUserRecord {
  uid: string;
  fullName: string;
  mobile: string;
  email?: string;
  role: string;
  status: "pending" | "approved" | "rejected" | "suspended";
  address?: {
    street?: string;
    city?: string;
    district?: string;
    pincode?: string;
  };
  experience?: string;
  photoUrl?: string;
  dateOfBirth?: string;
  bloodGroup?: string;
  approvedAt?: { seconds?: number };
}

export interface LiveProductRecord {
  id: string;
  name: string;
  sku: string;
  category: string;
  brand: string;
  price: number;
  mrp: number;
  unit: string;
  imageUrl?: string;
  imageUrls?: string[];
  published: boolean;
  inStock?: boolean;
  rewardRatePercent?: number;
  specs?: Record<string, string>;
}

export type BannerAudience = "all" | "plumber" | "employee";

export interface LiveBannerRecord {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  imageUrl?: string;
  audience?: BannerAudience;
  active: boolean;
}

export interface LiveInvoiceRecord {
  id: string;
  userId: string;
  userName: string;
  userMobile: string;
  billNumber: string;
  billDate: string;
  salesman?: string;
  billAmountPaise: number;
  rewardPaise?: number;
  imageUrl?: string;
  pageCount?: number;
  pageImages?: string[];
  status: "pending_review" | "approved" | "rejected";
}

export interface LiveRedemptionRecord {
  id: string;
  userId: string;
  userName: string;
  userMobile: string;
  amountPaise: number;
  payoutMethod: string;
  payoutDetail: string;
  status: "pending" | "paid" | "rejected";
  utrReference?: string;
}

export interface LiveWalletRecord {
  userId: string;
  availablePaise: number;
  pendingPaise: number;
  reservedPaise: number;
  lifetimePaise: number;
  redeemedPaise: number;
}

async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const { auth } = getFirebaseClient();
  const token = await auth?.currentUser?.getIdToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchLiveBusinessSettings(): Promise<LiveBusinessSettings | null> {
  if (
    cachedBusinessSettings &&
    Date.now() - cachedBusinessSettings.updatedAt < 120000
  ) {
    return cachedBusinessSettings.data;
  }
  const { db } = getFirebaseClient();
  if (!db) return null;
  const ref = doc(db, "businessSettings", "main");
  try {
    try {
      const cached = await getDocFromCache(ref);
      if (cached.exists()) {
        const data = cached.data() as LiveBusinessSettings;
        cachedBusinessSettings = { data, updatedAt: Date.now() };
        void getDoc(ref).then((fresh) => {
          if (fresh.exists()) {
            cachedBusinessSettings = {
              data: fresh.data() as LiveBusinessSettings,
              updatedAt: Date.now(),
            };
          }
        });
        return data;
      }
    } catch {
      // Cache miss — fetch from server
    }
    const snap = await getDoc(ref);
    const data = snap.exists() ? (snap.data() as LiveBusinessSettings) : null;
    cachedBusinessSettings = { data, updatedAt: Date.now() };
    return data;
  } catch {
    return null;
  }
}

export async function saveLiveBusinessSettings(
  data: Partial<LiveBusinessSettings>
): Promise<{ ok: boolean; error?: string }> {
  const { db } = getFirebaseClient();
  if (!db) return { ok: false, error: "Firebase not configured." };
  try {
    await setDoc(
      doc(db, "businessSettings", "main"),
      { ...data, updatedAt: serverTimestamp() },
      { merge: true }
    );
    if (
      data.verifyBaseUrl !== undefined ||
      data.plumberWelcomeBonusEnabled !== undefined ||
      data.plumberWelcomeBonusRupees !== undefined
    ) {
      const publicPatch: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (data.verifyBaseUrl !== undefined) {
        publicPatch.verifyBaseUrl = data.verifyBaseUrl.trim().replace(/\/$/, "");
      }
      if (data.plumberWelcomeBonusEnabled !== undefined) {
        publicPatch.plumberWelcomeBonusEnabled = Boolean(
          data.plumberWelcomeBonusEnabled
        );
      }
      if (data.plumberWelcomeBonusRupees !== undefined) {
        publicPatch.plumberWelcomeBonusRupees = Number(
          data.plumberWelcomeBonusRupees
        );
      }
      await setDoc(doc(db, "homeConfig", "publicSettings"), publicPatch, {
        merge: true,
      });
    }
    cachedBusinessSettings = null;
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save settings.",
    };
  }
}

export function subscribeLiveUsers(
  onData: (users: LiveUserRecord[]) => void,
  onlyPending = false
): Unsubscribe {
  return pollQuery(
    onlyPending ? "users:pending" : "users",
    () => {
      const { db } = getFirebaseClient();
      if (!db) return null;
      return onlyPending
        ? query(collection(db, "users"), where("status", "==", "pending"))
        : query(collection(db, "users"));
    },
    (id, data) => ({ uid: id, ...(data as Omit<LiveUserRecord, "uid">) }),
    onData,
    (rows) => rows.filter((u) => u.role !== "super_admin")
  );
}

export async function updateUserStatusLive(
  uid: string,
  status: "approved" | "rejected" | "suspended",
  approvedRole?: "plumber" | "marketing_staff"
): Promise<{ ok: boolean; error?: string }> {
  try {
    const headers = await getAdminAuthHeaders();
    const res = await fetch("/api/admin/users/status", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ uid, status, approvedRole }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    };
    if (res.ok) {
      invalidateLiveCache("users", "users:pending");
      return { ok: true };
    }
    // Fallback to direct client update if server route is unavailable
    const { db } = getFirebaseClient();
    if (db) {
      await updateDoc(doc(db, "users", uid), {
        status,
        ...(status === "approved"
          ? {
              ...(approvedRole ? { role: approvedRole } : {}),
              approvedAt: serverTimestamp(),
            }
          : {}),
        updatedAt: serverTimestamp(),
      });
      invalidateLiveCache("users", "users:pending");
      return { ok: true };
    }
    return { ok: false, error: json.error || "Failed to update user status." };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update user status.",
    };
  }
}

export async function managePlumberServerSide(payload: {
  action: "create" | "update";
  uid?: string;
  fullName: string;
  mobile: string;
  password?: string;
  status?: "approved" | "pending" | "suspended" | "rejected";
  street?: string;
  city?: string;
  district?: string;
  pincode?: string;
  experience?: string;
  photoUrl?: string;
  dateOfBirth?: string;
  bloodGroup?: string;
}): Promise<{ ok: boolean; uid?: string; error?: string }> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch("/api/admin/users/manage", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    uid?: string;
    error?: string;
  };
  return res.ok ? { ok: true, uid: json.uid } : { ok: false, error: json.error };
}

export async function deleteUserServerSide(
  uid: string,
  mobile?: string
): Promise<{ ok: boolean; error?: string }> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch("/api/admin/users/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ uid, mobile }),
  });
  const json = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
  };
  return res.ok ? { ok: true } : { ok: false, error: json.error };
}

export function subscribeLiveProducts(
  onData: (products: LiveProductRecord[]) => void
): Unsubscribe {
  return pollQuery(
    "products",
    () => {
      const { db } = getFirebaseClient();
      return db ? query(collection(db, "products")) : null;
    },
    (id, data) => ({ id, ...(data as Omit<LiveProductRecord, "id">) }),
    onData
  );
}

export async function createLiveProduct(
  product: Omit<LiveProductRecord, "id">
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const { db } = getFirebaseClient();
  if (!db) return { ok: false, error: "Firebase not configured." };
  try {
    const existingSnap = await getDocs(collection(db, "products"));
    const normSku = product.sku.trim().toLowerCase();
    const normName = product.name.trim().toLowerCase();
    const normBrand = product.brand.trim().toLowerCase();
    const normCat = product.category.trim().toLowerCase();

    const duplicate = existingSnap.docs.find((d) => {
      const data = d.data();
      const dSku = String(data.sku || "").trim().toLowerCase();
      const dName = String(data.name || "").trim().toLowerCase();
      const dBrand = String(data.brand || "").trim().toLowerCase();
      const dCat = String(data.category || "").trim().toLowerCase();
      return (
        (normSku && dSku === normSku) ||
        (dName === normName && dBrand === normBrand && dCat === normCat)
      );
    });

    if (duplicate) {
      return {
        ok: false,
        error: `Duplicate product blocked: "${product.name}" (SKU: ${product.sku}) already exists in the catalogue.`,
      };
    }

    const ref = await addDoc(collection(db, "products"), {
      ...product,
      inStock: product.inStock !== false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    invalidateLiveCache("products");
    return { ok: true, id: ref.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to create product.",
    };
  }
}

export async function fetchLiveProductById(
  id: string
): Promise<LiveProductRecord | null> {
  const { db } = getFirebaseClient();
  if (!db) return null;
  try {
    const snap = await getDoc(doc(db, "products", id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<LiveProductRecord, "id">) };
  } catch {
    return null;
  }
}

export async function updateLiveProduct(
  id: string,
  patch: Partial<Omit<LiveProductRecord, "id">>
): Promise<{ ok: boolean; error?: string }> {
  const { db } = getFirebaseClient();
  if (!db) return { ok: false, error: "Firebase not configured." };
  try {
    const cleanPatch: Record<string, unknown> = {
      ...patch,
      updatedAt: serverTimestamp(),
    };
    if (patch.imageUrl === undefined) {
      delete cleanPatch.imageUrl;
    }
    if (patch.imageUrls === undefined) {
      delete cleanPatch.imageUrls;
    }
    await updateDoc(doc(db, "products", id), cleanPatch);
    invalidateLiveCache("products");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update product.",
    };
  }
}

export async function toggleLiveProductStock(
  id: string,
  inStock: boolean
): Promise<{ ok: boolean; error?: string }> {
  const { db } = getFirebaseClient();
  if (!db) return { ok: false, error: "Firebase not configured." };
  try {
    await updateDoc(doc(db, "products", id), {
      inStock,
      updatedAt: serverTimestamp(),
    });
    invalidateLiveCache("products");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update stock status.",
    };
  }
}

export async function deleteLiveProduct(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  const { db } = getFirebaseClient();
  if (!db) return { ok: false, error: "Firebase not configured." };
  try {
    await deleteDoc(doc(db, "products", id));
    invalidateLiveCache("products");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete product.",
    };
  }
}

export function subscribeLiveBanners(
  onData: (banners: LiveBannerRecord[]) => void
): Unsubscribe {
  return pollQuery(
    "banners",
    () => {
      const { db } = getFirebaseClient();
      return db ? query(collection(db, "banners")) : null;
    },
    (id, data) => ({ id, ...(data as Omit<LiveBannerRecord, "id">) }),
    onData
  );
}

export async function publishLiveBanner(banner: {
  title: string;
  subtitle: string;
  ctaLabel: string;
  imageUrl?: string;
  audience?: BannerAudience;
  active: boolean;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const { db } = getFirebaseClient();
  if (!db) return { ok: false, error: "Firebase not configured." };
  try {
    const ref = await addDoc(collection(db, "banners"), {
      ...banner,
      audience: banner.audience ?? "all",
      createdAt: serverTimestamp(),
    });
    invalidateLiveCache("banners");
    return { ok: true, id: ref.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to publish banner.",
    };
  }
}

export async function toggleLiveBanner(
  id: string,
  active: boolean
): Promise<void> {
  const { db } = getFirebaseClient();
  if (!db) return;
  await updateDoc(doc(db, "banners", id), { active, updatedAt: serverTimestamp() });
}

export async function updateLiveBanner(
  id: string,
  patch: {
    title: string;
    subtitle: string;
    ctaLabel: string;
    imageUrl?: string | null;
    audience?: BannerAudience;
    active?: boolean;
  }
): Promise<{ ok: boolean; error?: string }> {
  const { db } = getFirebaseClient();
  if (!db) return { ok: false, error: "Firebase not configured." };
  try {
    const payload: Record<string, unknown> = {
      title: patch.title,
      subtitle: patch.subtitle,
      ctaLabel: patch.ctaLabel,
      audience: patch.audience ?? "all",
      updatedAt: serverTimestamp(),
    };
    if (patch.active !== undefined) {
      payload.active = patch.active;
    }
    if (patch.imageUrl === null || patch.imageUrl === "") {
      payload.imageUrl = deleteField();
    } else if (patch.imageUrl !== undefined) {
      payload.imageUrl = patch.imageUrl;
    }
    await updateDoc(doc(db, "banners", id), payload);
    invalidateLiveCache("banners");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update banner.",
    };
  }
}

export async function removeLiveBannerImage(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  const { db } = getFirebaseClient();
  if (!db) return { ok: false, error: "Firebase not configured." };
  try {
    await updateDoc(doc(db, "banners", id), {
      imageUrl: deleteField(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete banner image.",
    };
  }
}

export async function deleteLiveBanner(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  const { db } = getFirebaseClient();
  if (!db) return { ok: false, error: "Firebase not configured." };
  try {
    await deleteDoc(doc(db, "banners", id));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete banner.",
    };
  }
}

export function subscribeLiveInvoices(
  onData: (invoices: LiveInvoiceRecord[]) => void
): Unsubscribe {
  return pollQuery(
    "invoices",
    () => {
      const { db } = getFirebaseClient();
      return db ? query(collection(db, "purchaseInvoices")) : null;
    },
    (id, data) => ({ id, ...(data as Omit<LiveInvoiceRecord, "id">) }),
    onData
  );
}

export async function verifyInvoiceServerSide(payload: {
  invoiceId: string;
  decision: "approve" | "reject";
  billNumber: string;
  billDate: string;
  billAmountPaise: number;
  rewardPaise?: number;
  rewardRatePercent?: number;
  rejectionReason?: string;
}): Promise<{ ok: boolean; rewardPaise?: number; error?: string }> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch("/api/admin/invoices/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    rewardPaise?: number;
    error?: string;
  };
  return res.ok ? { ok: true, rewardPaise: json.rewardPaise } : { ok: false, error: json.error };
}

export function subscribeLiveRedemptions(
  onData: (rows: LiveRedemptionRecord[]) => void
): Unsubscribe {
  return pollQuery(
    "redemptions",
    () => {
      const { db } = getFirebaseClient();
      return db ? query(collection(db, "cashRedemptionRequests")) : null;
    },
    (id, data) => ({ id, ...(data as Omit<LiveRedemptionRecord, "id">) }),
    onData
  );
}

export async function processRedemptionServerSide(payload: {
  requestId: string;
  decision: "paid" | "rejected";
  utrReference?: string;
  note?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch("/api/admin/redemptions/process", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
  return res.ok ? { ok: true } : { ok: false, error: json.error };
}

export function subscribeLiveWallets(
  onData: (wallets: LiveWalletRecord[]) => void
): Unsubscribe {
  return pollQuery(
    "wallets",
    () => {
      const { db } = getFirebaseClient();
      return db ? query(collection(db, "loyaltyWallets")) : null;
    },
    (id, data) => ({ userId: id, ...(data as Omit<LiveWalletRecord, "userId">) }),
    onData
  );
}

export interface LiveAuditLogRecord {
  id: string;
  actorUid: string;
  event: string;
  targetReference: string;
  rewardPaise?: number;
  amountPaise?: number;
  createdAt?: { seconds?: number };
}

export interface LiveEmployeeRecord {
  id: string;
  code: string;
  fullName: string;
  designation: string;
  department: string;
  phone: string;
  bloodGroup?: string;
  dateOfBirth?: string;
  photoUrl?: string;
  issuedOn?: string;
  validTill?: string;
  status: string;
}

export interface LiveInvoiceLockRecord {
  id: string;
  billNumber: string;
  invoiceId: string;
  userId: string;
  rewardPaise: number;
}

export function subscribeLiveAuditLogs(
  onData: (rows: LiveAuditLogRecord[]) => void
): Unsubscribe {
  return pollQuery(
    "auditLogs",
    () => {
      const { db } = getFirebaseClient();
      return db ? query(collection(db, "auditLogs")) : null;
    },
    (id, data) => ({ id, ...(data as Omit<LiveAuditLogRecord, "id">) }),
    onData
  );
}

export function subscribeLiveEmployees(
  onData: (rows: LiveEmployeeRecord[]) => void
): Unsubscribe {
  return pollQuery(
    "employees",
    () => {
      const { db } = getFirebaseClient();
      return db ? query(collection(db, "employees")) : null;
    },
    (id, data) => ({ id, ...(data as Omit<LiveEmployeeRecord, "id">) }),
    onData
  );
}

export async function createLiveEmployee(
  emp: Omit<LiveEmployeeRecord, "id">
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const { db } = getFirebaseClient();
  if (!db) return { ok: false, error: "Firebase not configured." };
  try {
    const ref = await addDoc(collection(db, "employees"), {
      ...emp,
      createdAt: serverTimestamp(),
    });
    return { ok: true, id: ref.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save employee.",
    };
  }
}

export async function deleteInvoiceLockServerSide(
  id: string,
  deleteRelated = true
): Promise<{ ok: boolean; deletedCount?: number; deletedIds?: string[]; error?: string }> {
  try {
    const headers = await getAdminAuthHeaders();
    const res = await fetch(
      `/api/admin/invoices/locks?id=${encodeURIComponent(id)}&deleteRelated=${deleteRelated ? "true" : "false"}`,
      {
        method: "DELETE",
        headers,
      }
    );
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      deletedCount?: number;
      deletedIds?: string[];
      error?: string;
    };
    if (res.ok) {
      invalidateLiveCache("invoiceLocks", "auditLogs");
      return {
        ok: true,
        deletedCount: json.deletedCount,
        deletedIds: json.deletedIds,
      };
    }
    return { ok: false, error: json.error || "Failed to delete duplicate lock." };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete duplicate lock.",
    };
  }
}

export function subscribeLiveInvoiceLocks(
  onData: (rows: LiveInvoiceLockRecord[]) => void
): Unsubscribe {
  return pollQuery(
    "invoiceLocks",
    () => {
      const { db } = getFirebaseClient();
      return db ? query(collection(db, "invoiceRegistry")) : null;
    },
    (id, data) => ({ id, ...(data as Omit<LiveInvoiceLockRecord, "id">) }),
    onData
  );
}

/**
 * Parallel warm-prefetch of all core Admin Web collections so clicking any
 * sidebar tab renders instantaneously (0 ms) from warm cache.
 */
export function prefetchAdminCoreData(): void {
  void fetchLiveBusinessSettings();
  void fetchEmployeeActivitiesServerSide(false);
  const warmSubs = [
    subscribeLiveProducts(() => {}),
    subscribeLiveBanners(() => {}),
    subscribeLiveWallets(() => {}),
    subscribeLiveEmployees(() => {}),
    subscribeLiveAuditLogs(() => {}),
  ];
  setTimeout(() => {
    warmSubs.forEach((unsub) => unsub());
  }, 4000);
}

let cachedEmployeeActivities: {
  data: LiveEmployeeActivityRecord[];
  updatedAt: number;
} | null = null;
let inFlightEmployeeActivities: Promise<{
  ok: boolean;
  activities: LiveEmployeeActivityRecord[];
  error?: string;
}> | null = null;

export function invalidateEmployeeActivitiesCache(): void {
  cachedEmployeeActivities = null;
}

export interface LiveEmployeeActivityRecord {
  id: string;
  employeeId: string;
  employeeUid?: string;
  employeeName: string;
  employeeCode: string;
  activityType: string;
  activityDate: string;
  salesValuePaise: number;
  narration: string;
  rewardPaise: number;
  rewardRatePercent?: number;
  walletCredited: boolean;
  createdBy?: string;
  createdAtSeconds?: number;
}

export async function fetchEmployeeActivitiesServerSide(
  force = false
): Promise<{
  ok: boolean;
  activities: LiveEmployeeActivityRecord[];
  error?: string;
}> {
  if (
    !force &&
    cachedEmployeeActivities &&
    Date.now() - cachedEmployeeActivities.updatedAt < 15000
  ) {
    return { ok: true, activities: cachedEmployeeActivities.data };
  }
  if (!force && inFlightEmployeeActivities) {
    return inFlightEmployeeActivities;
  }

  const req = (async () => {
    try {
      const headers = await getAdminAuthHeaders();
      const res = await fetch("/api/admin/employees/activities", {
        method: "GET",
        headers,
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        activities?: LiveEmployeeActivityRecord[];
        error?: string;
      };
      if (res.ok) {
        const list = json.activities ?? [];
        cachedEmployeeActivities = { data: list, updatedAt: Date.now() };
        return { ok: true, activities: list };
      }
      return {
        ok: false,
        activities: cachedEmployeeActivities?.data ?? [],
        error: json.error || "Failed to load activities.",
      };
    } catch (err) {
      return {
        ok: false,
        activities: cachedEmployeeActivities?.data ?? [],
        error: err instanceof Error ? err.message : "Failed to load activities.",
      };
    } finally {
      inFlightEmployeeActivities = null;
    }
  })();

  inFlightEmployeeActivities = req;
  return req;
}

export async function createEmployeeActivityServerSide(payload: {
  employeeId: string;
  employeeUid?: string;
  employeeName: string;
  employeeCode: string;
  activityType: string;
  activityDate: string;
  salesValuePaise: number;
  narration: string;
  creditReward: boolean;
  rewardPaise: number;
  rewardRatePercent?: number;
}): Promise<{ ok: boolean; id?: string; walletCredited?: boolean; error?: string }> {
  try {
    const headers = await getAdminAuthHeaders();
    const res = await fetch("/api/admin/employees/activities", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(payload),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      id?: string;
      walletCredited?: boolean;
      error?: string;
    };
    if (res.ok) {
      invalidateEmployeeActivitiesCache();
      invalidateLiveCache("wallets", "auditLogs");
      return { ok: true, id: json.id, walletCredited: json.walletCredited };
    }
    return { ok: false, error: json.error || "Failed to log activity." };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to log activity.",
    };
  }
}

export async function splitEmployeeIncentiveServerSide(payload: {
  totalAmountPaise: number;
  splitMode: "equal_pool" | "per_person";
  targetScope: "all" | "selected" | "all_except";
  activityDate: string;
  narration: string;
  recipients: {
    employeeId: string;
    employeeUid?: string;
    employeeName: string;
    employeeCode: string;
  }[];
}): Promise<{
  ok: boolean;
  recipientCount?: number;
  creditedCount?: number;
  totalDistributedPaise?: number;
  perPersonPaise?: number;
  error?: string;
}> {
  try {
    const headers = await getAdminAuthHeaders();
    const res = await fetch("/api/admin/employees/activities/split", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(payload),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      recipientCount?: number;
      creditedCount?: number;
      totalDistributedPaise?: number;
      perPersonPaise?: number;
      error?: string;
    };
    if (res.ok) {
      invalidateEmployeeActivitiesCache();
      invalidateLiveCache("wallets", "auditLogs");
      return {
        ok: true,
        recipientCount: json.recipientCount,
        creditedCount: json.creditedCount,
        totalDistributedPaise: json.totalDistributedPaise,
        perPersonPaise: json.perPersonPaise,
      };
    }
    return { ok: false, error: json.error || "Failed to split incentive." };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to split incentive.",
    };
  }
}

export async function deleteEmployeeActivityServerSide(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const headers = await getAdminAuthHeaders();
    const res = await fetch(
      `/api/admin/employees/activities?id=${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers,
      }
    );
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    };
    return res.ok ? { ok: true } : { ok: false, error: json.error || "Failed to delete." };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete.",
    };
  }
}

export async function syncDigitalCardToFirestore(card: {
  token: string;
  cardType: "plumber_privilege" | "employee_id";
  cardCode: string;
  fullName: string;
  designation: string;
  department?: string;
  branchAddress?: string;
  validTill: string;
  status: "active" | "expired" | "revoked" | "awaiting_issuance";
  photoUrl?: string;
  dateOfBirth?: string;
  bloodGroup?: string;
  sourceUid?: string;
  sourceEmployeeId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const headers = await getAdminAuthHeaders();
    const res = await fetch("/api/admin/cards/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(card),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    };
    return res.ok ? { ok: true } : { ok: false, error: json.error || "Failed to sync card." };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to sync card.",
    };
  }
}
