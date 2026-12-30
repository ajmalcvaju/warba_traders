import admin from "firebase-admin";
import { NextResponse } from "next/server";
import { getAdminFirestore, requireSuperAdmin } from "@/lib/firebase-admin";

/**
 * DELETE /api/admin/invoices/locks?id=<lockId>&deleteRelated=true
 * Deletes a duplicate protection lock (and optionally all sibling IMG/OCR/WARBA_EST locks
 * for the same billNumber/invoiceId) from /invoiceRegistry.
 */
export async function DELETE(req: Request) {
  try {
    const caller = await requireSuperAdmin(req);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    const deleteRelated = searchParams.get("deleteRelated") !== "false";

    if (!id) {
      return NextResponse.json({ error: "Missing lock id." }, { status: 400 });
    }

    const db = getAdminFirestore();
    const lockRef = db.collection("invoiceRegistry").doc(id);
    const lockSnap = await lockRef.get();
    if (!lockSnap.exists) {
      return NextResponse.json({ error: "Duplicate lock not found." }, { status: 404 });
    }

    const data = lockSnap.data()!;
    const billNumber = String(data.billNumber ?? "").trim();
    const invoiceId = String(data.invoiceId ?? "").trim();

    const refsToDelete = new Map<string, admin.firestore.DocumentReference>();
    refsToDelete.set(lockRef.id, lockRef);

    if (deleteRelated) {
      if (invoiceId) {
        const byInv = await db
          .collection("invoiceRegistry")
          .where("invoiceId", "==", invoiceId)
          .get();
        byInv.docs.forEach((d) => refsToDelete.set(d.id, d.ref));
      }
      if (billNumber) {
        const byBill = await db
          .collection("invoiceRegistry")
          .where("billNumber", "==", billNumber)
          .get();
        byBill.docs.forEach((d) => refsToDelete.set(d.id, d.ref));
      }
    }

    const batch = db.batch();
    refsToDelete.forEach((ref) => batch.delete(ref));
    await batch.commit();

    await db.collection("auditLogs").add({
      actorUid: caller.uid,
      event: "duplicate_bill_lock_deleted",
      targetReference: billNumber ? `Bill #${billNumber} (${refsToDelete.size} locks)` : id,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      ok: true,
      deletedCount: refsToDelete.size,
      deletedIds: Array.from(refsToDelete.keys()),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete lock.";
    const status = message.toLowerCase().includes("unauthorized") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
