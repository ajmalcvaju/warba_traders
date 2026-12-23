import admin from "firebase-admin";
import { NextResponse } from "next/server";
import {
  getAdminAuth,
  getAdminFirestore,
  requireSuperAdmin,
} from "@/lib/firebase-admin";

/**
 * POST /api/admin/users/delete
 * Permanently deletes a plumber from BOTH Firebase Auth and Firestore /users/{uid}
 * so the mobile number can be re-registered cleanly. Super Admin only.
 */
export async function POST(req: Request) {
  try {
    const caller = await requireSuperAdmin(req);
    const body = (await req.json()) as { uid?: string; mobile?: string };
    const uid = String(body.uid || "").trim();
    if (!uid) {
      return NextResponse.json({ error: "Missing uid." }, { status: 400 });
    }
    if (uid === caller.uid) {
      return NextResponse.json(
        { error: "Cannot delete your own Super Admin account." },
        { status: 400 }
      );
    }

    const auth = getAdminAuth();
    const db = getAdminFirestore();

    // Prevent accidental deletion of another super_admin
    try {
      const targetUser = await auth.getUser(uid);
      if (targetUser.customClaims?.adminRole === "super_admin") {
        return NextResponse.json(
          { error: "Cannot delete a Super Admin account." },
          { status: 403 }
        );
      }
      await auth.deleteUser(uid);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== "auth/user-not-found") {
        throw err;
      }
    }

    await db.collection("users").doc(uid).delete();
    await db.collection("auditLogs").add({
      actorUid: caller.uid,
      event: "plumber_account_deleted",
      targetReference: body.mobile || uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ ok: true, uid });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete user.";
    const status = msg.startsWith("Unauthorized")
      ? 401
      : msg.startsWith("Forbidden")
        ? 403
        : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
