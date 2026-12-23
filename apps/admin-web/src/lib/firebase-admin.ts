import admin from "firebase-admin";

function initAdmin() {
  if (admin.apps.length > 0) return admin.apps[0]!;
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Missing FIREBASE_ADMIN_* environment variables.");
  }

  return admin.initializeApp({
    credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
  });
}

export function getAdminFirestore() {
  initAdmin();
  return admin.firestore();
}

export function getAdminAuth() {
  initAdmin();
  return admin.auth();
}

/**
 * Verifies the Bearer Firebase ID token and confirms `adminRole === "super_admin"`.
 */
export async function requireSuperAdmin(req: Request) {
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) {
    throw new Error("Unauthorized: missing Bearer token.");
  }
  const decoded = await getAdminAuth().verifyIdToken(token);
  if (decoded.adminRole !== "super_admin") {
    throw new Error("Forbidden: Super Admin permission required.");
  }
  return decoded;
}
