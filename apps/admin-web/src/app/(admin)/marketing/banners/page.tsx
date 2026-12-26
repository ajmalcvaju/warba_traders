"use client";

import React, { useEffect, useState } from "react";
import {
  Megaphone,
  Plus,
  Upload,
  Eye,
  Pencil,
  Trash2,
  ImageOff,
  Save,
  X,
} from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { SuccessModal } from "@/components/ui/success-modal";
import { ImagePreviewModal } from "@/components/ui/image-preview-modal";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import {
  deleteLiveBanner,
  publishLiveBanner,
  removeLiveBannerImage,
  subscribeLiveBanners,
  toggleLiveBanner,
  updateLiveBanner,
  type BannerAudience,
  type LiveBannerRecord,
} from "@/lib/firestore-live";

const AUDIENCE_OPTIONS: { value: BannerAudience; label: string; hint: string }[] = [
  { value: "plumber", label: "Plumber", hint: "Visible only to Plumbers" },
  { value: "employee", label: "Employee", hint: "Visible only to Employees" },
  { value: "all", label: "Both (All)", hint: "Visible to Plumbers & Employees" },
];

function getAudienceMeta(audience?: BannerAudience): {
  label: string;
  variant: "info" | "brand" | "gold";
} {
  if (audience === "employee") return { label: "Employees Only", variant: "brand" };
  if (audience === "plumber") return { label: "Plumbers Only", variant: "info" };
  return { label: "Plumbers & Employees", variant: "gold" };
}

export default function BannersPage() {
  const [banners, setBanners] = useState<LiveBannerRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Explore Offers");
  const [audience, setAudience] = useState<BannerAudience>("plumber");
  const [imageUrl, setImageUrl] = useState("");
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState("Banner Image Preview");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );
  const [successPopup, setSuccessPopup] = useState<{
    title: string;
    description: string;
  } | null>(null);

  const [confirmTarget, setConfirmTarget] = useState<{
    type: "delete_banner" | "delete_image";
    banner: LiveBannerRecord;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    const unsub = subscribeLiveBanners((rows) => {
      setBanners(rows);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setSubtitle("");
    setCtaLabel("Explore Offers");
    setAudience("plumber");
    setImageUrl("");
  };

  const startEdit = (banner: LiveBannerRecord) => {
    setEditingId(banner.id);
    setTitle(banner.title || "");
    setSubtitle(banner.subtitle || "");
    setCtaLabel(banner.ctaLabel || "Explore Offers");
    setAudience(banner.audience ?? "all");
    setImageUrl(banner.imageUrl || "");
    setMsg(null);
  };

  const handleBannerImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadImageToCloudinary(
        file,
        "warba_traders/banners",
        "w_1200,h_540,c_fill,f_auto,q_auto"
      );
      setImageUrl(uploaded.optimizedUrl);
      setMsg({
        tone: "success",
        text: `Banner image uploaded to Cloudinary (${uploaded.publicId}).`,
      });
    } catch (err) {
      setMsg({
        tone: "error",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);

    if (editingId) {
      const res = await updateLiveBanner(editingId, {
        title: title.trim(),
        subtitle: subtitle.trim(),
        ctaLabel: ctaLabel.trim() || "Explore Offers",
        audience,
        imageUrl: imageUrl.trim() ? imageUrl.trim() : null,
      });
      setSaving(false);
      if (res.ok) {
        setBanners((prev) =>
          prev.map((b) =>
            b.id === editingId
              ? {
                  ...b,
                  title: title.trim(),
                  subtitle: subtitle.trim(),
                  ctaLabel: ctaLabel.trim() || "Explore Offers",
                  audience,
                  imageUrl: imageUrl.trim() || undefined,
                }
              : b
          )
        );
        resetForm();
        setSuccessPopup({
          title: "Banner Updated Successfully",
          description: `"${title.trim()}" has been updated in live Firestore. The mobile home carousel updates automatically.`,
        });
      } else {
        setMsg({ tone: "error", text: res.error || "Failed to update banner." });
      }
      return;
    }

    const res = await publishLiveBanner({
      title: title.trim(),
      subtitle: subtitle.trim(),
      ctaLabel: ctaLabel.trim() || "Explore Offers",
      audience,
      imageUrl: imageUrl.trim() || undefined,
      active: true,
    });
    setSaving(false);
    if (res.ok) {
      if (res.id) {
        setBanners((prev) => [
          {
            id: res.id!,
            title: title.trim(),
            subtitle: subtitle.trim(),
            ctaLabel: ctaLabel.trim() || "Explore Offers",
            audience,
            imageUrl: imageUrl.trim() || undefined,
            active: true,
          },
          ...prev,
        ]);
      }
      resetForm();
      setSuccessPopup({
        title: "Banner Published Successfully",
        description: `"${title.trim()}" is now live in Firestore and synced to the mobile app.`,
      });
    } else {
      setMsg({ tone: "error", text: res.error || "Failed to publish banner." });
    }
  };

  const handleToggle = async (b: LiveBannerRecord) => {
    const nextActive = !b.active;
    setBanners((prev) =>
      prev.map((row) => (row.id === b.id ? { ...row, active: nextActive } : row))
    );
    await toggleLiveBanner(b.id, nextActive);
  };

  const handleConfirmAction = async () => {
    if (!confirmTarget) return;
    setConfirmBusy(true);

    if (confirmTarget.type === "delete_banner") {
      const res = await deleteLiveBanner(confirmTarget.banner.id);
      setConfirmBusy(false);
      if (res.ok) {
        setBanners((prev) => prev.filter((b) => b.id !== confirmTarget.banner.id));
        if (editingId === confirmTarget.banner.id) resetForm();
        setMsg({
          tone: "success",
          text: `Deleted banner "${confirmTarget.banner.title}" from Firestore.`,
        });
      } else {
        setMsg({ tone: "error", text: res.error || "Failed to delete banner." });
      }
      setConfirmTarget(null);
      return;
    }

    const res = await removeLiveBannerImage(confirmTarget.banner.id);
    setConfirmBusy(false);
    if (res.ok) {
      setBanners((prev) =>
        prev.map((b) =>
          b.id === confirmTarget.banner.id ? { ...b, imageUrl: undefined } : b
        )
      );
      if (editingId === confirmTarget.banner.id) {
        setImageUrl("");
      }
      setMsg({
        tone: "success",
        text: `Removed image from banner "${confirmTarget.banner.title}".`,
      });
    } else {
      setMsg({ tone: "error", text: res.error || "Failed to delete banner image." });
    }
    setConfirmTarget(null);
  };

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Live Promotional Banners"
        description="Create, edit, toggle, and delete promotional banners synced live to the WARBA TRADERS mobile home screen."
      />

      {msg && (
        <div
          className={`mb-4 rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center justify-between ${
            msg.tone === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <span>{msg.text}</span>
          <button type="button" onClick={() => setMsg(null)} className="hover:underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-6 h-fit">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">
              {editingId ? "Edit Live Banner" : "Create Live Banner"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
              >
                <X className="h-3 w-3" />
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Banner Headline
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Monsoon Plumbing & Pipe Deals"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#7B131E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subtitle / Offer Line
              </label>
              <input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g., Earn 1% instant loyalty cash on every verified bill"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#7B131E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Button Label
              </label>
              <input
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#7B131E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Target Audience *
              </label>
              <div className="grid grid-cols-3 gap-2">
                {AUDIENCE_OPTIONS.map((opt) => {
                  const selected = audience === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAudience(opt.value)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer text-center ${
                        selected
                          ? "bg-[#7B131E] text-white border-[#7B131E] shadow-xs"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {AUDIENCE_OPTIONS.find((o) => o.value === audience)?.hint}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Upload className="h-4 w-4 text-[#7B131E]" />
                  {uploading
                    ? "Uploading..."
                    : imageUrl
                      ? "Replace Banner Image"
                      : "Upload Banner Image (Cloudinary)"}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={handleBannerImage}
                    className="hidden"
                  />
                </label>
                {imageUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewTitle(
                          title ? `Banner Preview · ${title}` : "Banner Image Preview"
                        );
                        setPreviewSrc(imageUrl);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-2 text-xs font-semibold text-indigo-700"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageUrl("")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-700"
                    >
                      <ImageOff className="h-3.5 w-3.5" />
                      Delete Image
                    </button>
                  </>
                )}
              </div>

              {imageUrl && (
                <div className="relative rounded-xl overflow-hidden border border-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt="Uploaded banner preview"
                    onClick={() => {
                      setPreviewTitle(
                        title ? `Banner Preview · ${title}` : "Banner Image Preview"
                      );
                      setPreviewSrc(imageUrl);
                    }}
                    className="w-full h-28 object-cover cursor-pointer hover:opacity-95"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    aria-label="Remove banner image"
                    className="absolute top-2 right-2 rounded-full bg-slate-900/75 hover:bg-rose-600 text-white p-1.5 shadow"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={saving || uploading}
              className="w-full rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {editingId ? (
                <>
                  <Save className="h-4 w-4" />
                  {saving ? "Saving Changes..." : "Save Banner Changes"}
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  {saving ? "Publishing..." : "Publish Live Banner"}
                </>
              )}
            </button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">
              Published Banners ({banners.length})
            </h2>
            <Badge variant="success">Live Firestore</Badge>
          </div>
          {loading ? (
            <p className="text-xs text-slate-500">Loading banners...</p>
          ) : banners.length === 0 ? (
            <div className="py-10 text-center">
              <Megaphone className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">No live banners yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Create your first promotional banner on the left to display it on the mobile home screen.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {banners.map((b) => {
                const isEditing = editingId === b.id;
                return (
                  <div
                    key={b.id}
                    className={`rounded-2xl border p-4 transition-colors ${
                      isEditing
                        ? "border-[#7B131E] bg-[#FDF2F3]/50"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        {b.imageUrl && (
                          <div className="relative shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={b.imageUrl}
                              alt={b.title}
                              onClick={() => {
                                setPreviewTitle(`Banner · ${b.title}`);
                                setPreviewSrc(b.imageUrl ?? null);
                              }}
                              className="h-16 w-24 rounded-xl object-cover border border-slate-200 cursor-pointer hover:opacity-90"
                            />
                            <button
                              type="button"
                              title="Delete banner image"
                              onClick={() =>
                                setConfirmTarget({ type: "delete_image", banner: b })
                              }
                              className="absolute -top-1.5 -right-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white p-1 shadow"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate">
                            {b.title}
                          </div>
                          <div className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                            {b.subtitle}
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <Badge variant={b.active ? "success" : "neutral"}>
                              {b.active ? "Active on Mobile" : "Hidden"}
                            </Badge>
                            <Badge variant={getAudienceMeta(b.audience).variant}>
                              {getAudienceMeta(b.audience).label}
                            </Badge>
                            <span className="text-[11px] font-semibold text-[#7B131E]">
                              CTA: {b.ctaLabel}
                            </span>
                            {b.imageUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmTarget({ type: "delete_image", banner: b })
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
                              >
                                <ImageOff className="h-3 w-3" />
                                Delete Image
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(b)}
                          className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 text-xs font-semibold text-indigo-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggle(b)}
                          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {b.active ? "Hide" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmTarget({ type: "delete_banner", banner: b })
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <ImagePreviewModal
        src={previewSrc}
        title={previewTitle}
        onClose={() => setPreviewSrc(null)}
      />

      <ConfirmModal
        open={confirmTarget !== null}
        title={
          confirmTarget?.type === "delete_banner"
            ? "Delete Promotional Banner?"
            : "Delete Banner Image?"
        }
        description={
          confirmTarget?.type === "delete_banner"
            ? `This will permanently remove "${confirmTarget.banner.title}" from Firestore and the mobile home screen.`
            : `This will remove the uploaded photo from "${confirmTarget?.banner.title ?? "this banner"}" while keeping the banner text active.`
        }
        confirmLabel={
          confirmTarget?.type === "delete_banner" ? "Delete Banner" : "Delete Image"
        }
        tone="danger"
        loading={confirmBusy}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmTarget(null)}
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
