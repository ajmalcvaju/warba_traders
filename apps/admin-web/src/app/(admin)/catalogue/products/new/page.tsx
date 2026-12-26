"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Package, Plus, Trash2, CheckCircle2, Upload, Eye, X, Star } from "lucide-react";
import { Badge, Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import { ImagePreviewModal } from "@/components/ui/image-preview-modal";
import { SuccessModal } from "@/components/ui/success-modal";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import {
  createLiveProduct,
  fetchLiveProductById,
  updateLiveProduct,
} from "@/lib/firestore-live";

export default function AddEditProductPage() {
  const router = useRouter();
  const [editId, setEditId] = useState<string | null>(null);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("Plumbing & Pipes");
  const [brand, setBrand] = useState("");
  const [price, setPrice] = useState("");
  const [inStock, setInStock] = useState(true);
  const [rewardRatePercent, setRewardRatePercent] = useState<number>(1);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [specs, setSpecs] = useState([
    { key: "Size / Spec", value: "" },
  ]);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [successPopup, setSuccessPopup] = useState<{
    title: string;
    description: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const id = params.get("edit");
    if (!id) return;
    setEditId(id);
    setLoadingExisting(true);
    fetchLiveProductById(id).then((prod) => {
      setLoadingExisting(false);
      if (!prod) {
        setSavedMsg("Could not find the product to edit.");
        return;
      }
      setName(prod.name || "");
      setSku(prod.sku || "");
      setCategory(prod.category || "Plumbing & Pipes");
      setBrand(prod.brand || "");
      const formattedPrice =
        prod.unit && prod.unit !== "Piece"
          ? `${prod.price}/${prod.unit}`
          : String(prod.price ?? "");
      setPrice(formattedPrice);
      setInStock(prod.inStock !== false);
      setRewardRatePercent(
        typeof prod.rewardRatePercent === "number" ? prod.rewardRatePercent : 1
      );
      const imgs: string[] = [];
      if (Array.isArray(prod.imageUrls)) {
        for (const u of prod.imageUrls) {
          if (u && !imgs.includes(u)) imgs.push(u);
        }
      }
      if (prod.imageUrl && !imgs.includes(prod.imageUrl)) {
        imgs.unshift(prod.imageUrl);
      }
      setImageUrls(imgs);
      const specEntries = Object.entries(prod.specs ?? {});
      if (specEntries.length > 0) {
        setSpecs(specEntries.map(([key, value]) => ({ key, value })));
      }
    });
  }, []);

  const imageUrl = imageUrls[0] ?? "";

  const handleProductPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const remainingSlots = Math.max(0, 8 - imageUrls.length);
    const batch = files.slice(0, remainingSlots);
    if (batch.length === 0) {
      setSavedMsg("Maximum 8 product photos reached. Remove one to add another.");
      return;
    }
    setUploadingImg(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of batch) {
        const uploaded = await uploadImageToCloudinary(
          file,
          "warba_traders/products",
          "w_600,h_600,c_pad,b_white,f_auto,q_auto"
        );
        uploadedUrls.push(uploaded.optimizedUrl);
      }
      setImageUrls((prev) => [...prev, ...uploadedUrls]);
      setSavedMsg(
        `Uploaded ${uploadedUrls.length} product ${uploadedUrls.length === 1 ? "photo" : "photos"} to Cloudinary.`
      );
    } catch (err) {
      setSavedMsg(
        err instanceof Error ? `Upload error: ${err.message}` : "Image upload failed."
      );
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const removeProductPhoto = (idx: number) => {
    setImageUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const makePrimaryPhoto = (idx: number) => {
    setImageUrls((prev) => {
      if (idx <= 0 || idx >= prev.length) return prev;
      const picked = prev[idx];
      return [picked, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const handleSaveProduct = async (published: boolean) => {
    if (!name.trim() || !price.trim()) {
      setSavedMsg("Please enter Product Name and Display Price before saving.");
      return;
    }
    setSaving(true);
    const specMap: Record<string, string> = {};
    for (const s of specs) {
      if (s.key.trim() && s.value.trim()) specMap[s.key.trim()] = s.value.trim();
    }
    const numericPrice = Number.parseFloat(price.replace(/[^0-9.]/g, "")) || 0;
    const unitMatch = price.match(/\/\s*([A-Za-z]+)/);
    const parsedUnit = unitMatch ? unitMatch[1] : "Piece";
    const payload = {
      name: name.trim(),
      sku: sku.trim() || `WT-${Date.now().toString().slice(-5)}`,
      category,
      brand: brand.trim() || "WARBA",
      price: numericPrice,
      mrp: numericPrice,
      unit: parsedUnit,
      imageUrl: imageUrl || undefined,
      imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
      published,
      inStock,
      rewardRatePercent,
      specs: specMap,
    };
    const res = editId
      ? await updateLiveProduct(editId, payload)
      : await createLiveProduct(payload);
    setSaving(false);
    if (res.ok) {
      setSuccessPopup({
        title: editId
          ? "Product Updated Successfully"
          : "Product Added Successfully",
        description: editId
          ? `"${payload.name}" has been updated in live Firestore and synced to the mobile app.`
          : `"${payload.name}" has been published to live Firestore and is now visible in the catalogue.`,
      });
    } else {
      setSavedMsg(`Error: ${res.error ?? "Sign in as Super Admin to save products."}`);
    }
  };

  const addSpecRow = () => setSpecs((s) => [...s, { key: "", value: "" }]);
  const removeSpecRow = (idx: number) =>
    setSpecs((s) => s.filter((_, i) => i !== idx));

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title={editId ? "Edit Product" : "Add New Product"}
        description={
          loadingExisting
            ? "Loading product details from Firestore..."
            : "Configure dynamic category specifications, stock availability, and preview the live mobile enquiry card."
        }
      />

      {savedMsg && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          {savedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-6">
          <h2 className="text-base font-bold text-slate-900">
            Product Details &amp; Category Specs
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Catalogue items route enquiries directly to WARBA TRADERS WhatsApp Business (no online checkout).
          </p>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Product Name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Barcode
              </label>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#7B131E] bg-white"
              >
                <option>Plumbing &amp; Pipes</option>
                <option>Electrical</option>
                <option>Sanitary</option>
                <option>Hardware</option>
                <option>Lighting</option>
                <option>Paints</option>
                <option>Power &amp; Hand Tools</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Brand
              </label>
              <input
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Display Price (INR)
              </label>
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono text-slate-900 outline-none focus:border-[#7B131E]"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3">
            <div>
              <div className="text-xs font-bold text-slate-800">
                Stock Availability
              </div>
              <div className="text-[11px] text-slate-500">
                Mark as Out of Stock to display an Out of Stock badge on the mobile app.
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setInStock(true)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                  inStock
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                In Stock
              </button>
              <button
                type="button"
                onClick={() => setInStock(false)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                  !inStock
                    ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                Out of Stock
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/50 px-4 py-3">
            <div>
              <div className="text-xs font-bold text-slate-800">
                Plumber Loyalty Tier
              </div>
              <div className="text-[11px] text-slate-500">
                Standard products earn 1%; selected special products earn 0.5% (Admin decides final reward on mixed bills).
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {[1, 0.5].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setRewardRatePercent(rate)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                    rewardRatePercent === rate
                      ? "bg-[#7B131E] text-white border-[#7B131E] shadow-xs"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {rate}% Reward
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Category Specifications */}
          <div className="mt-5 rounded-2xl bg-slate-50 border border-slate-200/70 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-800">
                Dynamic Category Specifications
              </span>
              <button
                type="button"
                onClick={addSpecRow}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7B131E] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Attribute
              </button>
            </div>
            <div className="space-y-2.5">
              {specs.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    placeholder="Attribute (e.g. Thread Size)"
                    value={row.key}
                    onChange={(e) => {
                      const next = [...specs];
                      next[idx] = { ...row, key: e.target.value };
                      setSpecs(next);
                    }}
                    className="col-span-5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#7B131E]"
                  />
                  <input
                    placeholder="Value (e.g. 1 Inch BSP)"
                    value={row.value}
                    onChange={(e) => {
                      const next = [...specs];
                      next[idx] = { ...row, value: e.target.value };
                      setSpecs(next);
                    }}
                    className="col-span-6 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#7B131E]"
                  />
                  <button
                    type="button"
                    onClick={() => removeSpecRow(idx)}
                    className="col-span-1 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-red-600 flex items-center justify-center"
                    aria-label="Remove spec"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Product Photographs (Multiple · Cloudinary Signed Upload · Up to 8)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <Upload className="h-4 w-4 text-[#7B131E]" />
                {uploadingImg
                  ? "Uploading to Cloudinary..."
                  : imageUrls.length > 0
                    ? `Add More Photos (${imageUrls.length}/8)`
                    : "Upload Product Photos"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleProductPhoto}
                  className="hidden"
                />
              </label>
              {imageUrls.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPreviewSrc(imageUrls[0])}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3.5 py-2.5 text-xs font-semibold text-indigo-700"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview Primary
                </button>
              )}
            </div>
            {imageUrls.length > 0 && (
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {imageUrls.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="group relative rounded-xl border border-slate-200 bg-white overflow-hidden"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`${name || "Product"} photo ${idx + 1}`}
                      onClick={() => setPreviewSrc(url)}
                      className="h-24 w-full object-cover cursor-pointer hover:opacity-90"
                    />
                    <button
                      type="button"
                      onClick={() => removeProductPhoto(idx)}
                      title="Remove photo"
                      className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <div className="px-2 py-1.5 flex items-center justify-between gap-1 bg-slate-50 border-t border-slate-100">
                      {idx === 0 ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#7B131E]">
                          <Star className="h-3 w-3 fill-[#7B131E]" />
                          Cover
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => makePrimaryPhoto(idx)}
                          className="text-[10px] font-semibold text-slate-600 hover:text-[#7B131E]"
                        >
                          Set Cover
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPreviewSrc(url)}
                        className="text-[10px] font-semibold text-indigo-600 hover:underline inline-flex items-center gap-0.5"
                      >
                        <Eye className="h-3 w-3" />
                        View
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <ImagePreviewModal
            src={previewSrc}
            title={name ? `Product Photo · ${name}` : "Product Photo Preview"}
            onClose={() => setPreviewSrc(null)}
          />

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveProduct(false)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Save as Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveProduct(true)}
              className="rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-5 py-2.5 text-xs font-semibold shadow-sm"
            >
              {saving
                ? editId
                  ? "Saving Changes..."
                  : "Publishing..."
                : editId
                  ? "Save Product Changes"
                  : "Publish to Mobile App"}
            </button>
          </div>
        </Card>

        {/* Live Mobile Product Card Preview */}
        <Card className="lg:col-span-5 p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-bold text-slate-900">
              Mobile Product Card Preview
            </h3>
            <span className="text-xs text-slate-400">WhatsApp Enquiry Flow</span>
          </div>

          <div className="mx-auto w-full max-w-[300px] rounded-3xl border border-slate-200 bg-white p-3.5 shadow-lg shadow-slate-200/60">
            <div className="h-44 rounded-2xl bg-gradient-to-br from-slate-100 to-cyan-50/70 flex flex-col items-center justify-center relative border border-slate-200/60 overflow-hidden">
              <span
                className={`absolute top-2.5 right-2.5 z-10 rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                  inStock
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
              >
                {inStock ? "In Stock" : "Out of Stock"}
              </span>
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl} alt={name || "Product"} className="h-full w-full object-contain bg-white p-2" />
              ) : (
                <>
                  <Package className="h-14 w-14 text-cyan-700/70" />
                  <span className="text-[10px] font-medium text-slate-500 mt-2">
                    Upload photo for live Cloudinary preview
                  </span>
                </>
              )}
            </div>

            <div className="mt-3.5 px-1">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="brand">
                  {brand} · {category.split(" ")[0]}
                </Badge>
                <span className="font-mono text-[10px] text-slate-400">{sku}</span>
              </div>

              <h4 className="mt-2.5 text-sm font-bold text-slate-900 leading-snug">
                {name || "Product Name"}
              </h4>

              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-lg font-extrabold text-[#7B131E] tabular-nums">
                  ₹{price || "0.00"}
                </span>
                <span className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  +₹{((Number.parseFloat(price.replace(/[^0-9.]/g, "")) || 0) * (rewardRatePercent / 100)).toFixed(2)} ({rewardRatePercent}%)
                </span>
              </div>

              <div className="mt-3 space-y-1">
                {specs.filter((s) => s.key && s.value).map((s, i) => (
                  <div key={i} className="flex justify-between text-[11px] text-slate-500">
                    <span>{s.key}</span>
                    <span className="font-semibold text-slate-700">{s.value}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="mt-4 w-full rounded-xl bg-emerald-600 text-white py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Enquire on WhatsApp
              </button>
            </div>
          </div>
        </Card>
      </div>

      <SuccessModal
        open={successPopup !== null}
        title={successPopup?.title ?? "Done Successfully"}
        description={successPopup?.description ?? ""}
        buttonLabel="Go to Product List"
        secondaryLabel={editId ? undefined : "Add Another Product"}
        onSecondary={
          editId
            ? undefined
            : () => {
                setSuccessPopup(null);
                setName("");
                setSku("");
                setPrice("");
                setImageUrls([]);
              }
        }
        onClose={() => {
          setSuccessPopup(null);
          router.push("/catalogue/products");
        }}
      />
    </div>
  );
}
