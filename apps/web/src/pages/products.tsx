import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Boxes,
  Calendar,
  Camera,
  ChevronRight,
  ImageOff,
  Minus,
  MoveLeft,
  MoveRight,
  Package,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import type { Product } from "@mekha/types";

import { ApiError, apiRequest } from "../lib/api";
import { supabase } from "../lib/supabase";
import { ConfirmDialog } from "../components/ConfirmDialog";

const MAX_PHOTOS = 3;

const PHOTO_ACCENTS = [
  { bg: "#eef2ff", fg: "#4f46e5" },
  { bg: "#fdf2f8", fg: "#db2777" },
  { bg: "#f0fdf4", fg: "#16a34a" },
  { bg: "#fff7ed", fg: "#ea580c" },
  { bg: "#f0f9ff", fg: "#0284c7" },
  { bg: "#faf5ff", fg: "#9333ea" },
];

function accentFor(id: string) {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }
  return PHOTO_ACCENTS[hash % PHOTO_ACCENTS.length];
}

export function stockBadge(
  stockCount: number,
): { tone: "low" | "out"; label: string } | null {
  if (stockCount <= 0) return { tone: "out", label: "ໝົດສ໊ຕ໊ອກ" };
  if (stockCount <= 5) return { tone: "low", label: "ສ໊ຕ໊ອກໃກ້ໝົດ" };
  return null;
}

export function profitMargin(
  price: number,
  cost: number | null,
): { percent: number; perUnit: number } | null {
  if (cost === null || !Number.isFinite(cost) || price <= 0) return null;
  return {
    percent: Math.round(((price - cost) / price) * 100),
    perUnit: price - cost,
  };
}

async function resizeImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / bitmap.width);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");
  ctx.drawImage(bitmap, 0, 0, width, height);
  const type = file.type === "image/png" ? "image/png" : "image/jpeg";
  return await new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Resize failed"))),
      type,
      0.85,
    );
  });
}

function useSellerToken() {
  const navigate = useNavigate();
  return async function accessToken() {
    const session = supabase
      ? (await supabase.auth.getSession()).data.session
      : null;
    if (!session) {
      navigate(`/login?return=${encodeURIComponent("/dashboard/products")}`, {
        replace: true,
      });
      return null;
    }
    return session.access_token;
  };
}

function ProductCard({
  product,
  onDelete,
}: {
  product: Product;
  onDelete: (product: Product) => void;
}) {
  const badge = stockBadge(product.stock_count);
  const accent = accentFor(product.id);
  return (
    <div className="product-card">
      <Link
        className="product-card__link"
        to={`/dashboard/products/${product.id}`}
      >
        <div
          className="product-photo"
          style={
            product.photo_urls[0]
              ? undefined
              : { background: accent.bg, color: accent.fg }
          }
          aria-hidden="true"
        >
          {product.photo_urls[0] ? (
            <img src={product.photo_urls[0]} alt="" />
          ) : (
            <Package size={24} />
          )}
        </div>
        <div className="product-card__body">
          <div className="product-card__heading">
            <h2>{product.name_lao || product.name}</h2>
            <ChevronRight className="product-card__chevron" size={18} aria-hidden="true" />
          </div>
          <div className="product-meta">
            <span className="product-meta__price">{product.price.toLocaleString()} ₭</span>
            <span>ຄົງເຫຼືອ {product.stock_count} ຊິ້ນ</span>
            {badge && (
              <span className={`mk-stock-badge mk-stock-badge--${badge.tone}`}>
                {badge.label}
              </span>
            )}
          </div>
        </div>
      </Link>
      <button
        className="product-card__delete"
        type="button"
        aria-label="ລຶບສິນຄ້າ"
        onClick={() => onDelete(product)}
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}

const STOCK_TABS = [
  { key: "all", label: "ທັງໝົດ" },
  { key: "low", label: "ໃກ້ໝົດ" },
  { key: "out", label: "ໝົດແລ້ວ" },
] as const;

export function ProductListPage() {
  const accessToken = useSellerToken();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<(typeof STOCK_TABS)[number]["key"]>("all");
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);

  const products = useQuery({
    queryKey: ["seller-products"],
    queryFn: async () => {
      const token = await accessToken();
      if (!token) throw new ApiError("Unauthorized", 401, "UNAUTHORIZED");
      return apiRequest<{ data: Product[] }>("/v1/products", {
        headers: { Authorization: `Bearer ${token}` },
      });
    },
  });

  async function remove(id: string) {
    const token = await accessToken();
    if (!token) return;
    await apiRequest(`/v1/products/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    await products.refetch();
  }

  const list = products.data?.data ?? [];
  const needle = query.trim().toLowerCase();
  const searched = needle
    ? list.filter((product) =>
        `${product.name} ${product.name_lao ?? ""}`
          .toLowerCase()
          .includes(needle),
      )
    : list;
  const lowCount = list.filter((product) => stockBadge(product.stock_count)?.tone === "low").length;
  const outCount = list.filter((product) => product.stock_count <= 0).length;
  const filtered = searched.filter((product) => {
    if (tab === "low") return stockBadge(product.stock_count)?.tone === "low";
    if (tab === "out") return product.stock_count <= 0;
    return true;
  });

  return (
    <div className="page-enter product-list-page">
      <header className="product-hero">
        <div>
          <p className="eyebrow">Seller OS</p>
          <h1>ສິນຄ້າ ({list.length})</h1>
          <p className="product-hero__intro">ຈັດການສິນຄ້າ ແລະ ຮູບພາບໃຫ້ເປັນມືອາຊີບ</p>
        </div>
        <span className="product-hero__icon" aria-hidden="true">
          <Boxes size={26} />
        </span>
      </header>

      <label className="seller-search-box products-search">
        <Search size={18} aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ຄົ້ນຫາສິນຄ້າ..."
        />
      </label>

      <div className="product-tabs" role="tablist">
        {STOCK_TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={t.key === tab}
            className={`product-tab${t.key === tab ? " is-active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
            {t.key === "low" && lowCount > 0 && (
              <span className="product-tab__count">{lowCount}</span>
            )}
            {t.key === "out" && outCount > 0 && (
              <span className="product-tab__count">{outCount}</span>
            )}
          </button>
        ))}
      </div>

      {products.isLoading && (
        <div className="profile-loading skeleton" aria-label="ກຳລັງໂຫຼດ" />
      )}
      {!products.isLoading && filtered.length === 0 && (
        <div className="search-message">
          <Package size={30} aria-hidden="true" />
          <h2>{list.length === 0 ? "ຍັງບໍ່ມີສິນຄ້າ" : "ບໍ່ພົບສິນຄ້ານີ້"}</h2>
          {list.length === 0 && (
            <Link className="primary-link" to="/dashboard/products/new">
              <Plus size={18} aria-hidden="true" /> ເພີ່ມສິນຄ້າທຳອິດ
            </Link>
          )}
        </div>
      )}
      {filtered.length > 0 && (
        <div className="product-list">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onDelete={setPendingDelete}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="ລຶບສິນຄ້ານີ້ບໍ?"
        description={
          pendingDelete
            ? `"${pendingDelete.name_lao || pendingDelete.name}" ຈະຖືກລຶບຖາວອນ ແລະ ຈະບໍ່ສະແດງໃຫ້ຜູ້ຊື້ເຫັນອີກ`
            : undefined
        }
        confirmLabel="ລຶບສິນຄ້າ"
        cancelLabel="ຍົກເລີກ"
        tone="danger"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          const target = pendingDelete;
          setPendingDelete(null);
          if (target) void remove(target.id);
        }}
      />
    </div>
  );
}

function ProductGallery({ photos, name }: { photos: string[]; name: string }) {
  const [active, setActive] = useState(0);

  if (photos.length === 0) {
    return (
      <div className="product-gallery">
        <div className="product-gallery__main product-gallery__main--empty">
          <ImageOff size={38} aria-hidden="true" />
          <span>ຍັງບໍ່ມີຮູບພາບ</span>
        </div>
      </div>
    );
  }

  return (
    <div className="product-gallery">
      <div className="product-gallery__main">
        <img src={photos[active]} alt={name} />
        <span className="product-gallery__ai-chip">
          <Sparkles size={13} aria-hidden="true" /> AI Studio · ໄວໆນີ້
        </span>
      </div>
      {photos.length > 1 && (
        <div className="product-gallery__dots" aria-hidden="true">
          {photos.map((_, index) => (
            <span
              key={index}
              className={`product-gallery__dot${index === active ? " is-active" : ""}`}
            />
          ))}
        </div>
      )}
      {photos.length > 1 && (
        <div className="product-gallery__thumbs">
          {photos.map((url, index) => (
            <button
              key={url}
              type="button"
              aria-label={`ເບິ່ງຮູບທີ ${index + 1}`}
              className={`product-gallery__thumb${index === active ? " is-active" : ""}`}
              onClick={() => setActive(index)}
            >
              <img src={url} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const accessToken = useSellerToken();
  const [pendingDelete, setPendingDelete] = useState(false);
  const [error, setError] = useState("");

  const products = useQuery({
    queryKey: ["seller-products"],
    queryFn: async () => {
      const token = await accessToken();
      if (!token) throw new ApiError("Unauthorized", 401, "UNAUTHORIZED");
      return apiRequest<{ data: Product[] }>("/v1/products", {
        headers: { Authorization: `Bearer ${token}` },
      });
    },
  });

  const product = products.data?.data.find((item) => item.id === id) ?? null;

  async function remove() {
    if (!id) return;
    setError("");
    try {
      const token = await accessToken();
      if (!token) return;
      await apiRequest(`/v1/products/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      navigate("/dashboard/products");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "ລຶບສິນຄ້າບໍ່ສຳເລັດ");
    }
  }

  if (products.isLoading) {
    return <div className="profile-loading skeleton" aria-label="ກຳລັງໂຫຼດ" />;
  }

  if (!product) {
    return (
      <div className="page-enter product-detail-page">
        <p className="form-error">ບໍ່ພົບສິນຄ້ານີ້</p>
        <Link className="text-link" to="/dashboard/products">
          <ArrowLeft size={16} aria-hidden="true" /> ກັບໄປລາຍການສິນຄ້າ
        </Link>
      </div>
    );
  }

  const badge = stockBadge(product.stock_count);
  const margin = profitMargin(product.price, product.cost);

  return (
    <article className="page-enter product-detail-page">
      <header className="product-detail__header">
        <Link className="product-detail__icon-btn" to="/dashboard/products" aria-label="ກັບຄືນ">
          <ArrowLeft size={20} />
        </Link>
        <Link
          className="product-detail__icon-btn"
          to={`/dashboard/products/${product.id}/edit`}
          aria-label="ແກ້ໄຂສິນຄ້າ"
        >
          <Pencil size={17} />
        </Link>
      </header>

      <ProductGallery photos={product.photo_urls} name={product.name_lao || product.name} />

      <div className="product-detail__body">
        <div className="product-detail__title">
          <div>
            <p className="eyebrow">ສິນຄ້າ</p>
            <h1>{product.name_lao || product.name}</h1>
            {product.name_lao && product.name_lao !== product.name && (
              <p className="product-detail__subname">{product.name}</p>
            )}
          </div>
          {badge && (
            <span className={`mk-stock-badge mk-stock-badge--${badge.tone}`}>{badge.label}</span>
          )}
        </div>

        <div className="product-detail__price-row">
          <span className="product-detail__price">{product.price.toLocaleString()} ₭</span>
          <span className="product-detail__stock">ຄົງເຫຼືອ {product.stock_count} ຊິ້ນ</span>
        </div>

        {product.sku && (
          <p className="product-detail__sku">
            <Tag size={14} aria-hidden="true" /> {product.sku}
          </p>
        )}

        <section className="product-detail__panel">
          <p className="eyebrow">
            <Wallet size={13} aria-hidden="true" /> ຂໍ້ມູນສ່ວນຕົວ (ຜູ້ຊື້ບໍ່ເຫັນ)
          </p>
          <div className="product-detail__panel-row">
            <span>ຕົ້ນທຶນ</span>
            <strong>{product.cost !== null ? `${product.cost.toLocaleString()} ₭` : "—"}</strong>
          </div>
          {margin && (
            <div className="product-detail__panel-row">
              <span>ກຳໄລ</span>
              <strong className="product-detail__margin">
                {margin.percent}% · {margin.perUnit.toLocaleString()} ₭ ຕໍ່ຊິ້ນ
              </strong>
            </div>
          )}
        </section>

        <p className="product-detail__meta">
          <Calendar size={13} aria-hidden="true" /> ເພີ່ມເມື່ອ{" "}
          {new Date(product.created_at).toLocaleDateString("lo-LA")}
        </p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <footer className="product-detail-actions">
        <Link className="mk-button mk-button--primary" to={`/dashboard/products/${product.id}/edit`}>
          <Pencil size={16} /> ແກ້ໄຂສິນຄ້າ
        </Link>
        <button
          className="mk-button mk-button--ghost"
          type="button"
          onClick={() => setPendingDelete(true)}
        >
          <Trash2 size={16} /> ລຶບສິນຄ້າ
        </button>
      </footer>

      <ConfirmDialog
        open={pendingDelete}
        title="ລຶບສິນຄ້ານີ້ບໍ?"
        description={`"${product.name_lao || product.name}" ຈະຖືກລຶບຖາວອນ ແລະ ຈະບໍ່ສະແດງໃຫ້ຜູ້ຊື້ເຫັນອີກ`}
        confirmLabel="ລຶບສິນຄ້າ"
        cancelLabel="ຍົກເລີກ"
        tone="danger"
        onCancel={() => setPendingDelete(false)}
        onConfirm={() => {
          setPendingDelete(false);
          void remove();
        }}
      />
    </article>
  );
}

export function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const accessToken = useSellerToken();

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [cost, setCost] = useState("");
  const [stockCount, setStockCount] = useState("0");
  const [sku, setSku] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const products = useQuery({
    queryKey: ["seller-products"],
    enabled: isEdit,
    queryFn: async () => {
      const token = await accessToken();
      if (!token) throw new ApiError("Unauthorized", 401, "UNAUTHORIZED");
      return apiRequest<{ data: Product[] }>("/v1/products", {
        headers: { Authorization: `Bearer ${token}` },
      });
    },
  });

  useEffect(() => {
    if (!isEdit || !products.data) return;
    const product = products.data.data.find((item) => item.id === id);
    if (!product) return;
    setName(product.name_lao || product.name);
    setPrice(String(product.price));
    setCost(product.cost === null ? "" : String(product.cost));
    setStockCount(String(product.stock_count));
    setSku(product.sku ?? "");
    setPhotos(product.photo_urls);
  }, [products.data, id, isEdit]);

  async function addPhoto(file?: File) {
    if (!file || photos.length >= MAX_PHOTOS) return;
    if (!["image/jpeg", "image/png"].includes(file.type))
      return setError("ຮັບສະເພາະຮູບ JPG ຫຼື PNG");
    setError("");
    setUploading(true);
    try {
      const blob = await resizeImage(file);
      const token = await accessToken();
      if (!token || !supabase) return;
      const signed = await apiRequest<{
        upload_url: string;
        token: string;
        path: string;
        public_url: string;
      }>("/v1/products/photo-upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ mime_type: blob.type }),
      });
      const uploaded = await supabase.storage
        .from("product-photos")
        .uploadToSignedUrl(signed.path, signed.token, blob, {
          contentType: blob.type,
        });
      if (uploaded.error) throw uploaded.error;
      setPhotos((current) => [...current, signed.public_url]);
    } catch {
      setError("ອັບໂຫລດຮູບບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່");
    } finally {
      setUploading(false);
    }
  }

  function removePhoto(index: number) {
    setPhotos((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  function movePhoto(index: number, direction: -1 | 1) {
    setPhotos((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsedPrice = Number(price);
    if (!name.trim()) return setError("ກະລຸນາໃສ່ຊື່ສິນຄ້າ");
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0)
      return setError("ລາຄາຂາຍບໍ່ຖືກຕ້ອງ");
    setSaving(true);
    setError("");
    try {
      const token = await accessToken();
      if (!token) return;
      const payload = {
        name: name.trim(),
        price: parsedPrice,
        cost: cost.trim() ? Number(cost) : undefined,
        stock_count: Math.max(0, Math.trunc(Number(stockCount)) || 0),
        sku: sku.trim() || undefined,
        photo_urls: photos,
      };
      if (isEdit) {
        await apiRequest(`/v1/products/${id}`, {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        });
        navigate(`/dashboard/products/${id}`);
      } else {
        const created = await apiRequest<{ data: Product }>("/v1/products", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        });
        navigate(`/dashboard/products/${created.data.id}`);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "ບັນທຶກສິນຄ້າບໍ່ສຳເລັດ");
    } finally {
      setSaving(false);
    }
  }

  const margin = profitMargin(Number(price) || 0, cost.trim() ? Number(cost) : null);
  const cancelTo = isEdit ? `/dashboard/products/${id}` : "/dashboard/products";

  return (
    <div className="page-enter product-form-page">
      <header>
        <p className="eyebrow">Product catalogue</p>
        <h1>{isEdit ? "ແກ້ໄຂສິນຄ້າ" : "ເພີ່ມສິນຄ້າ"}</h1>
      </header>
      <div className="product-photo-field">
        <span className="mk-field__label">ຮູບສິນຄ້າ</span>
        <div className="product-photo-list">
          {photos.map((url, index) => (
            <div className="product-photo-thumb" key={url}>
              <img src={url} alt="" />
              <div className="product-photo-thumb__actions">
                <button
                  type="button"
                  disabled={index === 0}
                  aria-label="ຍ້າຍໄປກ່ອນ"
                  onClick={() => movePhoto(index, -1)}
                >
                  <MoveLeft size={14} />
                </button>
                <button
                  type="button"
                  aria-label="ລຶບຮູບ"
                  onClick={() => removePhoto(index)}
                >
                  <X size={14} />
                </button>
                <button
                  type="button"
                  disabled={index === photos.length - 1}
                  aria-label="ຍ້າຍໄປຫຼັງ"
                  onClick={() => movePhoto(index, 1)}
                >
                  <MoveRight size={14} />
                </button>
              </div>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className="product-photo-add">
              {uploading ? <span>ກຳລັງອັບໂຫລດ…</span> : <Camera size={22} />}
              <input
                type="file"
                accept="image/jpeg,image/png"
                capture="environment"
                disabled={uploading}
                onChange={(event) => {
                  void addPhoto(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
          )}
        </div>
        <p className="product-photo-field__hint">
          <Sparkles size={13} aria-hidden="true" /> ຖ່າຍຮູບຮອບສິນຄ້າ (360°) — ໄວໆນີ້ AI ຈະຊ່ວຍລຶບພື້ນຫຼັງ
          ແລະ ສ້າງວິດີໂອໂຄສະນາໃຫ້ອັດຕະໂນມັດ
        </p>
      </div>
      <form className="product-form" onSubmit={(event) => void submit(event)}>
        <label className="mk-field mk-field--wide">
          <span className="mk-field__label">ຊື່ສິນຄ້າ *</span>
          <input
            className="mk-input"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="mk-field">
          <span className="mk-field__label">ລາຄາຂາຍ * (₭)</span>
          <input
            className="mk-input"
            required
            inputMode="numeric"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
          />
        </label>
        <label className="mk-field">
          <span className="mk-field__label">ຕົ້ນທຶນ (₭)</span>
          <input
            className="mk-input"
            inputMode="numeric"
            value={cost}
            onChange={(event) => setCost(event.target.value)}
          />
          <span className="mk-field__helper">ສ່ວນຕົວ — ຜູ້ຊື້ບໍ່ເຫັນ</span>
        </label>
        <label className="mk-field">
          <span className="mk-field__label">ຈຳນວນສ໊ຕ໊ອກ</span>
          <div className="product-stock-stepper">
            <button
              type="button"
              aria-label="ຫຼຸດຈຳນວນ"
              onClick={() =>
                setStockCount(String(Math.max(0, Math.trunc(Number(stockCount) || 0) - 1)))
              }
            >
              <Minus size={16} />
            </button>
            <input
              className="mk-input"
              inputMode="numeric"
              value={stockCount}
              onChange={(event) => setStockCount(event.target.value)}
            />
            <button
              type="button"
              aria-label="ເພີ່ມຈຳນວນ"
              onClick={() => setStockCount(String(Math.trunc(Number(stockCount) || 0) + 1))}
            >
              <Plus size={16} />
            </button>
          </div>
        </label>
        <label className="mk-field mk-field--wide">
          <span className="mk-field__label">SKU / ລະຫັດສິນຄ້າ</span>
          <input
            className="mk-input"
            value={sku}
            onChange={(event) => setSku(event.target.value)}
          />
        </label>
        {margin && (
          <p className="product-margin mk-field--wide">
            ກຳໄລ: {margin.percent}% ({margin.perUnit.toLocaleString()} ₭ ຕໍ່ຊິ້ນ)
          </p>
        )}
        {error && (
          <p className="form-error mk-field--wide" role="alert">
            {error}
          </p>
        )}
        <div className="dashboard-edit-form-actions mk-field--wide">
          <button className="mk-button mk-button--primary" disabled={saving}>
            {saving ? "ກຳລັງບັນທຶກ…" : "ບັນທຶກສິນຄ້າ"}
          </button>
          <Link className="mk-button mk-button--ghost" to={cancelTo}>
            ຍົກເລີກ
          </Link>
        </div>
      </form>
    </div>
  );
}
