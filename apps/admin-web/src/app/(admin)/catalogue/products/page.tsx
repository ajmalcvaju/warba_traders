"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Card, DevModeBanner, PageHeader } from "@/components/ui/primitives";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  deleteLiveProduct,
  subscribeLiveProducts,
  toggleLiveProductStock,
  type LiveProductRecord,
} from "@/lib/firestore-live";

export default function ProductCataloguePage() {
  const [products, setProducts] = useState<LiveProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [stockFilter, setStockFilter] = useState<"all" | "in_stock" | "out_of_stock">("all");
  const [pendingDelete, setPendingDelete] = useState<LiveProductRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeLiveProducts((rows) => {
      setProducts(rows);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleToggleStock = async (p: LiveProductRecord) => {
    const currentlyInStock = p.inStock !== false;
    const nextInStock = !currentlyInStock;
    setTogglingId(p.id);
    setProducts((prev) =>
      prev.map((row) => (row.id === p.id ? { ...row, inStock: nextInStock } : row))
    );
    const res = await toggleLiveProductStock(p.id, nextInStock);
    if (!res.ok) {
      setProducts((prev) =>
        prev.map((row) => (row.id === p.id ? { ...row, inStock: currentlyInStock } : row))
      );
    }
    setTogglingId(null);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    const res = await deleteLiveProduct(pendingDelete.id);
    setDeleting(false);
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== pendingDelete.id));
    }
    setPendingDelete(null);
  };

  const filtered = products.filter((p) => {
    const catOk = category === "All" || p.category === category;
    const isInStock = p.inStock !== false;
    const stockOk =
      stockFilter === "all" ||
      (stockFilter === "in_stock" ? isInStock : !isInStock);
    const q = search.trim().toLowerCase();
    const qOk =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q);
    return catOk && stockOk && qOk;
  });

  return (
    <div>
      <DevModeBanner />
      <PageHeader
        title="Live Product Catalogue"
        description="Products published here sync directly to the WARBA TRADERS mobile app via live Firestore & Cloudinary."
        actions={
          <Link
            href="/catalogue/products/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#7B131E] hover:bg-[#961926] text-white px-4 py-2 text-xs font-semibold shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </Link>
        }
      />

      <Card className="p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product name, Barcode, or brand..."
            className="w-full rounded-xl bg-slate-100 border border-transparent focus:bg-white focus:border-[#7B131E]/40 pl-9 pr-3 py-2 text-xs outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={stockFilter}
            onChange={(e) =>
              setStockFilter(e.target.value as "all" | "in_stock" | "out_of_stock")
            }
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 bg-white outline-none"
          >
            <option value="all">All Stock</option>
            <option value="in_stock">In Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 bg-white outline-none"
          >
            <option>All</option>
            <option>Plumbing &amp; Pipes</option>
            <option>Electrical</option>
            <option>Sanitary</option>
            <option>Hardware</option>
            <option>Lighting</option>
            <option>Paints</option>
            <option>Power &amp; Hand Tools</option>
          </select>
        </div>
      </Card>

      {loading ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          Loading live products from Firestore...
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <Package className="h-9 w-9 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">
            {products.length === 0
              ? "No Products Published Yet"
              : "No Matching Products"}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {products.length === 0
              ? 'Click "Add Product" to upload your first WARBA TRADERS product with a Cloudinary photo.'
              : "Try clearing your search, category, or stock filter."}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const isInStock = p.inStock !== false;
            return (
              <Card key={p.id} className="p-4 flex gap-3.5 items-center">
                <div className="h-16 w-16 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center relative">
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className={`h-full w-full object-cover ${!isInStock ? "opacity-55 grayscale" : ""}`}
                    />
                  ) : (
                    <Package className="h-7 w-7 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-slate-400 truncate">
                      {p.sku}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={togglingId === p.id}
                        onClick={() => handleToggleStock(p)}
                        title="Click to toggle In Stock / Out of Stock"
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold border transition-colors ${
                          isInStock
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                            : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                        }`}
                      >
                        {isInStock ? "In Stock" : "Out of Stock"}
                      </button>
                      <Link
                        href={`/catalogue/products/new?edit=${encodeURIComponent(p.id)}`}
                        title={`Edit ${p.name}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(p)}
                        title={`Delete ${p.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-sm font-bold text-slate-900 truncate mt-0.5">
                    {p.name}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {p.brand} · {p.category}
                  </div>
                  <div className="text-sm font-extrabold text-[#7B131E] mt-1 tabular-nums">
                    ₹{Number(p.price).toFixed(2)}
                    {p.unit && p.unit !== "Piece" ? (
                      <span className="text-[11px] font-semibold text-slate-500">
                        /{p.unit}
                      </span>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingDelete)}
        tone="danger"
        title="Delete Product?"
        description={
          pendingDelete
            ? `Permanently delete "${pendingDelete.name}" (${pendingDelete.sku}) from the live catalogue and mobile app?`
            : ""
        }
        confirmLabel="Delete Product"
        cancelLabel="Cancel"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
