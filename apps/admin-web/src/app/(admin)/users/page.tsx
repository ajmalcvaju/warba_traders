"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  ShieldAlert,
  CheckCircle2,
  Trash2,
  Users,
  UserPlus,
  Pencil,
  Eye,
  EyeOff,
  PhoneCall,
  Upload,
  X,
  MessageCircle,
  CreditCard,
  MapPin,
  Calendar,
  Droplets,
  Briefcase,
} from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { SuccessModal } from "@/components/ui/success-modal";
import { ImagePreviewModal } from "@/components/ui/image-preview-modal";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import {
  deleteUserServerSide,
  managePlumberServerSide,
  subscribeLiveUsers,
  updateUserStatusLive,
  type LiveUserRecord,
} from "@/lib/firestore-live";
import { getInitials } from "@/lib/utils";

interface PlumberFormState {
  mode: "create" | "update";
  uid?: string;
  fullName: string;
  mobile: string;
  password: string;
  status: "approved" | "pending" | "suspended" | "rejected";
  street: string;
  city: string;
  district: string;
  pincode: string;
  experience: string;
  photoUrl: string;
  dateOfBirth: string;
  bloodGroup: string;
}

const EMPTY_FORM: PlumberFormState = {
  mode: "create",
  fullName: "",
  mobile: "",
  password: "",
  status: "approved",
  street: "",
  city: "Calicut",
  district: "Kozhikode",
  pincode: "",
  experience: "",
  photoUrl: "",
  dateOfBirth: "",
  bloodGroup: "",
};

export default function AllUsersPage() {
  const [users, setUsers] = useState<LiveUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [queryText, setQueryText] = useState("");
  const [roleTab, setRoleTab] = useState<"plumber" | "employee" | "all">("plumber");
  const [statusFilter, setStatusFilter] = useState("all");
  const [notice, setNotice] = useState<string | null>(null);
  const [deletingUid, setDeletingUid] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<LiveUserRecord | null>(null);
  const [pendingApproveUser, setPendingApproveUser] =
    useState<LiveUserRecord | null>(null);
  const [approvingRole, setApprovingRole] = useState(false);
  const [viewingUser, setViewingUser] = useState<LiveUserRecord | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PlumberFormState>(EMPTY_FORM);
  const [showPass, setShowPass] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successPopup, setSuccessPopup] = useState<{
    title: string;
    description: string;
  } | null>(null);

  useEffect(() => {
    const unsub = subscribeLiveUsers((rows) => {
      setUsers(rows);
      setLoading(false);
    }, false);
    return () => unsub();
  }, []);

  const nonAdminUsers = users.filter((u) => {
    const r = (u.role || "").toLowerCase();
    return r !== "admin" && r !== "super_admin";
  });
  const plumberCount = nonAdminUsers.filter(
    (u) => u.role !== "marketing_staff"
  ).length;
  const employeeCount = nonAdminUsers.filter(
    (u) => u.role === "marketing_staff"
  ).length;

  const filtered = nonAdminUsers.filter((u) => {
    const roleOk =
      roleTab === "all"
        ? true
        : roleTab === "employee"
          ? u.role === "marketing_staff"
          : u.role !== "marketing_staff";
    const statusOk = statusFilter === "all" || u.status === statusFilter;
    const q = queryText.trim().toLowerCase();
    const qOk =
      !q ||
      (u.fullName || "").toLowerCase().includes(q) ||
      (u.mobile || "").toLowerCase().includes(q);
    return roleOk && statusOk && qOk;
  });

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setShowPass(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (u: LiveUserRecord) => {
    setForm({
      mode: "update",
      uid: u.uid,
      fullName: u.fullName || "",
      mobile: (u.mobile || "").replace(/^\+91/, ""),
      password: "",
      status: u.status,
      street: u.address?.street || "",
      city: u.address?.city || "",
      district: u.address?.district || "Kozhikode",
      pincode: u.address?.pincode || "",
      experience: u.experience || "",
      photoUrl: u.photoUrl || "",
      dateOfBirth: u.dateOfBirth || "",
      bloodGroup: u.bloodGroup || "",
    });
    setShowPass(false);
    setFormError(null);
    setModalOpen(true);
  };

  const handlePlumberPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setUploadingPhoto(true);
    try {
      const uploaded = await uploadImageToCloudinary(
        file,
        "warba_traders/id_cards",
        "c_fill,g_face,w_400,h_400,f_auto,q_auto"
      );
      setForm((prev) => ({ ...prev, photoUrl: uploaded.optimizedUrl }));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to upload photo to Cloudinary."
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavingForm(true);
    const res = await managePlumberServerSide({
      action: form.mode,
      uid: form.uid,
      fullName: form.fullName,
      mobile: form.mobile,
      password: form.password || undefined,
      status: form.status,
      street: form.street,
      city: form.city,
      district: form.district,
      pincode: form.pincode,
      experience: form.experience,
      photoUrl: form.photoUrl,
      dateOfBirth: form.dateOfBirth,
      bloodGroup: form.bloodGroup,
    });
    setSavingForm(false);
    if (!res.ok) {
      setFormError(res.error ?? "Failed to save plumber.");
      return;
    }
    setModalOpen(false);
    setSuccessPopup({
      title:
        form.mode === "create"
          ? "User Added Successfully"
          : "User Updated Successfully",
      description:
        form.mode === "create"
          ? `Registered ${form.fullName} live in Firebase Authentication & Firestore! They can sign in on the mobile app immediately.`
          : `Updated ${form.fullName}'s profile${form.password ? " and reset password" : ""} in live Firebase.`,
    });
  };

  const handleStatusChange = async (
    u: LiveUserRecord,
    next: "approved" | "suspended",
    approvedRole?: "plumber" | "marketing_staff"
  ) => {
    const res = await updateUserStatusLive(u.uid, next, approvedRole);
    if (res.ok) {
      setSuccessPopup({
        title: "User Status Updated Successfully",
        description:
          next === "approved"
            ? `${u.fullName} approved as ${
                approvedRole === "marketing_staff"
                  ? "EMPLOYEE"
                  : "REGISTERED PLUMBER"
              } in live Firestore.`
            : `${u.fullName} updated to ${next.toUpperCase()} in live Firestore.`,
      });
    } else {
      setNotice(`Error: ${res.error}`);
    }
  };

  const handleConfirmApproveRole = async (
    role: "plumber" | "marketing_staff"
  ) => {
    if (!pendingApproveUser) return;
    setApprovingRole(true);
    await handleStatusChange(pendingApproveUser, "approved", role);
    setApprovingRole(false);
    setPendingApproveUser(null);
  };

  const confirmDeleteUser = async () => {
    if (!pendingDelete) return;
    const u = pendingDelete;
    setDeletingUid(u.uid);
    const res = await deleteUserServerSide(u.uid, u.mobile);
    setDeletingUid(null);
    setPendingDelete(null);
    if (res.ok) {
      setUsers((prev) => prev.filter((row) => row.uid !== u.uid));
      setNotice(
        `Deleted ${u.fullName} (${u.mobile}) from Firebase Authentication & Firestore.`
      );
    } else {
      setNotice(`Error: ${res.error ?? "Failed to delete plumber."}`);
    }
  };

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="All Plumbers & Employees"
        description="View and manage Registered Plumbers and approved WARBA TRADERS Employees separately."
        actions={
          <div className="flex items-center gap-2.5 flex-wrap">
            <Badge variant="brand">{plumberCount} Plumbers</Badge>
            <Badge variant="info">{employeeCount} Employees</Badge>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-4 py-2 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              Register Plumber
            </button>
          </div>
        }
      />

      {/* Plumbers vs Employees Separate Tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(
          [
            { id: "plumber", label: "Registered Plumbers", count: plumberCount },
            { id: "employee", label: "Employees", count: employeeCount },
            { id: "all", label: "All Users", count: nonAdminUsers.length },
          ] as const
        ).map((tab) => {
          const active = roleTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold border transition-all cursor-pointer ${
                active
                  ? "bg-[#7B131E] text-white border-[#7B131E] shadow-xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="hover:underline">
            Dismiss
          </button>
        </div>
      )}

      <Card className="p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search plumber name or mobile..."
            className="w-full rounded-xl bg-slate-100 border border-transparent focus:bg-white focus:border-[#7B131E]/40 pl-9 pr-3 py-2 text-xs outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {(["all", "approved", "pending", "suspended", "rejected"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                statusFilter === s
                  ? "bg-[#7B131E] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          Loading live plumber directory from Firestore...
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <Users className="h-8 w-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">No plumbers found</p>
          <p className="text-xs text-slate-500 mt-1">
            Click &ldquo;Register Plumber&rdquo; above or wait for plumbers to sign up on the mobile app.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Plumber</th>
                  <th className="px-5 py-3 font-semibold">Location</th>
                  <th className="px-5 py-3 font-semibold">Experience</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-[#7B131E] text-white text-[11px] font-bold flex items-center justify-center overflow-hidden border border-slate-200 shrink-0">
                          {u.photoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={u.photoUrl}
                              alt={u.fullName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            getInitials(u.fullName || "P")
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">{u.fullName}</div>
                          <div className="text-[11px] font-mono text-slate-500">{u.mobile}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {[u.address?.city, u.address?.district].filter(Boolean).join(", ") || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{u.experience || "—"}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-1">
                        <Badge
                          variant={
                            u.status === "approved"
                              ? "success"
                              : u.status === "pending"
                                ? "warning"
                                : "danger"
                          }
                        >
                          {u.status}
                        </Badge>
                        <Badge
                          variant={
                            u.role === "marketing_staff" ? "info" : "neutral"
                          }
                        >
                          {u.role === "marketing_staff"
                            ? "Employee"
                            : "Plumber"}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingUser(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 text-[11px] font-semibold text-indigo-700"
                        >
                          <Eye className="h-3 w-3" />
                          View
                        </button>
                        {u.mobile && (
                          <a
                            href={`tel:${u.mobile}`}
                            title={`Call ${u.fullName} (${u.mobile})`}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 text-[11px] font-semibold text-blue-700"
                          >
                            <PhoneCall className="h-3 w-3" />
                            Call
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        {u.status === "approved" ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(u, "suspended")}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-50"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingApproveUser(u)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={deletingUid === u.uid}
                          onClick={() => setPendingDelete(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {deletingUid === u.uid ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Styled Choose Approval Role Modal */}
      {pendingApproveUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[3px]"
            onClick={() => !approvingRole && setPendingApproveUser(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-100">
            <button
              type="button"
              disabled={approvingRole}
              onClick={() => setPendingApproveUser(null)}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="text-lg font-bold text-slate-900">
              Approve {pendingApproveUser.fullName}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Choose whether to approve{" "}
              <span className="font-mono font-semibold text-slate-700">
                {pendingApproveUser.mobile}
              </span>{" "}
              as a <strong>Registered Plumber</strong> or as an{" "}
              <strong>Employee</strong>.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2.5">
              <button
                type="button"
                disabled={approvingRole}
                onClick={() => handleConfirmApproveRole("plumber")}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white py-3 px-4 text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <CheckCircle2 className="h-4 w-4" />
                {approvingRole ? "Approving..." : "Approve as Registered Plumber"}
              </button>
              <button
                type="button"
                disabled={approvingRole}
                onClick={() => handleConfirmApproveRole("marketing_staff")}
                className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white py-3 px-4 text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <Briefcase className="h-4 w-4" />
                {approvingRole ? "Approving..." : "Approve as Employee"}
              </button>
              <button
                type="button"
                disabled={approvingRole}
                onClick={() => setPendingApproveUser(null)}
                className="w-full rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 py-2.5 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Styled Register / Edit Plumber Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[3px]"
            onClick={() => !savingForm && setModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {form.mode === "create"
                    ? "Register New Plumber"
                    : `Edit Plumber · ${form.fullName}`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {form.mode === "create"
                    ? "Creates both Firebase Auth login and Firestore profile immediately."
                    : "Update profile details, status, or reset password for this plumber."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="mt-4 space-y-3.5">
              {formError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-800">
                  {formError}
                </div>
              )}

              {/* Plumber Profile Photo Upload (Cloudinary Signed) */}
              <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="h-14 w-14 rounded-full bg-[#7B131E] text-white font-bold flex items-center justify-center overflow-hidden border-2 border-white shadow-sm shrink-0">
                  {form.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.photoUrl}
                      alt={form.fullName || "Plumber"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(form.fullName || "P")
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-800">
                    Plumber Photograph
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Used on profile &amp; Privilege ID Card (auto face-cropped).
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <Upload className="h-3.5 w-3.5 text-[#7B131E]" />
                      {uploadingPhoto
                        ? "Uploading..."
                        : form.photoUrl
                          ? "Change Photo"
                          : "Upload Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePlumberPhoto}
                        className="hidden"
                      />
                    </label>
                    {form.photoUrl && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPreviewPhotoUrl(form.photoUrl)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700"
                        >
                          <Eye className="h-3 w-3" />
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, photoUrl: "" }))}
                          className="text-[11px] font-semibold text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g., Mohammed Rasheed"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#7B131E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number (+91) *
                  </label>
                  <input
                    required
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    placeholder="10-digit mobile"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono outline-none focus:border-[#7B131E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {form.mode === "create"
                      ? "Password (min 6 chars) *"
                      : "Reset Password (optional)"}
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? "text" : "password"}
                      required={form.mode === "create"}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder={
                        form.mode === "create"
                          ? "Enter password"
                          : "Leave blank to keep current"
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 pr-9 py-2 text-sm outline-none focus:border-[#7B131E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Account Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as PlumberFormState["status"],
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white outline-none focus:border-[#7B131E]"
                  >
                    <option value="approved">Approved (Can Sign In)</option>
                    <option value="pending">Pending Review</option>
                    <option value="suspended">Suspended</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Street / House Name
                </label>
                <input
                  value={form.street}
                  onChange={(e) => setForm({ ...form, street: e.target.value })}
                  placeholder="House / Road / Locality"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#7B131E]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Place / Post Office
                  </label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g., Pullaloor"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#7B131E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    District
                  </label>
                  <select
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm bg-white outline-none focus:border-[#7B131E]"
                  >
                    <option>Kozhikode</option>
                    <option>Malappuram</option>
                    <option>Wayanad</option>
                    <option>Kannur</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    PIN Code
                  </label>
                  <input
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    placeholder="673602"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono outline-none focus:border-[#7B131E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date of Birth (Optional)
                  </label>
                  <input
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                    placeholder="e.g., 15 May 1996"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#7B131E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Blood Group (Optional)
                  </label>
                  <select
                    value={form.bloodGroup}
                    onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white outline-none focus:border-[#7B131E]"
                  >
                    <option value="">Not Provided</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Experience / Work Area
                </label>
                <input
                  value={form.experience}
                  onChange={(e) => setForm({ ...form, experience: e.target.value })}
                  placeholder="e.g., 6 years · Pullaloor & Kunnamangalam"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#7B131E]"
                />
              </div>

              <div className="pt-3 flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={savingForm}
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="flex-1 rounded-xl bg-[#7B131E] hover:bg-[#961926] disabled:opacity-60 text-white py-2.5 text-xs font-semibold shadow-sm"
                >
                  {savingForm
                    ? "Saving..."
                    : form.mode === "create"
                      ? "Register Plumber"
                      : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingUser && (() => {
        const u = viewingUser;
        const memberId = `WT-PLB-${u.uid.slice(0, 6).toUpperCase()}`;
        let issuedOn = "Pending";
        let validTill = "10 yrs from approval";
        if (u.approvedAt?.seconds) {
          const d = new Date(u.approvedAt.seconds * 1000);
          const v = new Date(d.getFullYear() + 10, d.getMonth(), d.getDate());
          issuedOn = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
          validTill = v.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
        }
        const fullAddress = [
          u.address?.street,
          u.address?.city,
          u.address?.district,
          u.address?.pincode,
        ]
          .filter(Boolean)
          .join(", ");
        const waDigits = (u.mobile || "").replace(/\D/g, "");
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[2px]">
            <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
              <div className="warba-maroon-gradient px-6 py-5 text-white flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="h-14 w-14 rounded-full bg-white/15 border-2 border-white/60 overflow-hidden flex items-center justify-center text-base font-extrabold shrink-0">
                    {u.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={u.photoUrl}
                        alt={u.fullName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(u.fullName || "P")
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-bold leading-tight">{u.fullName}</h3>
                    <div className="text-xs text-white/80 font-mono mt-0.5">
                      {memberId} · {u.mobile}
                    </div>
                    <div className="mt-1.5">
                      <Badge
                        variant={
                          u.status === "approved"
                            ? "success"
                            : u.status === "pending"
                              ? "warning"
                              : "danger"
                        }
                      >
                        {u.status}
                      </Badge>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingUser(null)}
                  className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Calendar className="h-3.5 w-3.5 text-[#7B131E]" />
                      Date of Birth
                    </div>
                    <div className="mt-1 font-bold text-slate-900">
                      {u.dateOfBirth?.trim() || "Not provided"}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Droplets className="h-3.5 w-3.5 text-[#7B131E]" />
                      Blood Group
                    </div>
                    <div className="mt-1 font-bold text-slate-900">
                      {u.bloodGroup?.trim() || "N/A"}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <div className="text-[11px] text-slate-500">Privilege Card Issued</div>
                    <div className="mt-1 font-bold text-slate-900">{issuedOn}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <div className="text-[11px] text-slate-500">Valid Until (10 Years)</div>
                    <div className="mt-1 font-bold text-slate-900">{validTill}</div>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-2">
                  <div className="flex items-start gap-2">
                    <PhoneCall className="h-3.5 w-3.5 text-[#7B131E] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[11px] text-slate-500">Contact Number</div>
                      {u.mobile?.trim() ? (
                        <a
                          href={`tel:${u.mobile}`}
                          className="font-mono font-bold text-slate-900 hover:text-[#7B131E] hover:underline mt-0.5 inline-block"
                        >
                          {u.mobile}
                        </a>
                      ) : (
                        <div className="font-semibold text-slate-900 mt-0.5">
                          Not provided
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-2 pt-1.5 border-t border-slate-200/60">
                    <MapPin className="h-3.5 w-3.5 text-[#7B131E] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[11px] text-slate-500">Full Address</div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        {fullAddress || "Not provided"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 pt-1.5 border-t border-slate-200/60">
                    <Briefcase className="h-3.5 w-3.5 text-[#7B131E] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[11px] text-slate-500">Experience / Work Area</div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        {u.experience?.trim() || "Not provided"}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {u.mobile && (
                    <a
                      href={`tel:${u.mobile}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3.5 py-2 text-xs font-semibold text-blue-700"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      Call
                    </a>
                  )}
                  {waDigits && (
                    <a
                      href={`https://wa.me/${waDigits}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  )}
                  <Link
                    href="/staff/id-cards"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    ID Card
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setViewingUser(null);
                      openEditModal(u);
                    }}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-4 py-2 text-xs font-semibold"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Plumber
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <ImagePreviewModal
        src={previewPhotoUrl}
        title={form.fullName ? `Plumber Photo · ${form.fullName}` : "Plumber Photo Preview"}
        onClose={() => setPreviewPhotoUrl(null)}
      />

      <ConfirmModal
        open={Boolean(pendingDelete)}
        tone="danger"
        title="Delete Plumber Account?"
        description={
          pendingDelete
            ? `Permanently delete ${pendingDelete.fullName} (${pendingDelete.mobile}) from both Firebase Authentication and Firestore? This frees up the mobile number for fresh registration.`
            : ""
        }
        confirmLabel="Delete Permanently"
        cancelLabel="Cancel"
        loading={Boolean(deletingUid)}
        onConfirm={confirmDeleteUser}
        onCancel={() => setPendingDelete(null)}
      />

      <SuccessModal
        open={successPopup !== null}
        title={successPopup?.title ?? "Done Successfully"}
        description={successPopup?.description ?? ""}
        onClose={() => setSuccessPopup(null)}
      />
    </div>
  );
}
