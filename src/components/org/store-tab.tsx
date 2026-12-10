import { useEffect, useState } from "react";
import { navigateExternal, openExternalWindow, closeExternalWindow } from "@/lib/external-nav";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Plus, Trash2, Pencil, ShoppingBag, X, Package, Truck, MapPin, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Img } from "@/components/shared/smart-img";
import { ImageUpload } from "@/components/shared/image-upload";
import { createProductCheckout, getOrgPaymentStatus } from "@/lib/stripe.functions";

type Product = {
  id: string;
  org_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  image_url: string | null;
  inventory: number | null;
  is_active: boolean;
  sort_order: number;
  requires_shipping: boolean | null;
  pickup_address: string | null;
  contact_email: string | null;
  category: string | null;
  images?: string[] | null;
};

const MAX_PRODUCT_IMAGES = 6;
function productImages(p: Product): string[] {
  const list = (p.images ?? []).filter(Boolean);
  if (list.length) return list;
  return p.image_url ? [p.image_url] : [];
}

type Order = {
  id: string;
  created_at: string;
  quantity: number;
  status: string;
  buyer_total_cents: number;
  ship_name: string | null;
  ship_email: string | null;
  ship_phone: string | null;
  ship_address: Record<string, string | null> | null;
  buyer_note: string | null;
  product_id: string;
  fulfillment: string | null;
};

function formatAddress(a: Record<string, string | null> | null) {
  if (!a) return null;
  return [a.line1, a.line2, [a.city, a.state].filter(Boolean).join(", "), a.postal_code, a.country]
    .filter(Boolean)
    .join(" · ");
}

const money = (c: number) => `$${(c / 100).toFixed(2).replace(/\.00$/, "")}`;

export function StoreTab({
  orgId,
  canManage,
  title = "Shop",
}: {
  orgId: string;
  canManage: boolean;
  title?: string;
}) {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [viewing, setViewing] = useState<Product | null>(null);
  const [payoutsReady, setPayoutsReady] = useState<boolean | null>(null);
  const [buying, setBuying] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [showOrders, setShowOrders] = useState(false);
  const [choosing, setChoosing] = useState<Product | null>(null);
  const [category, setCategory] = useState("All");

  const loadOrders = async () => {
    const { data } = await supabase
      .from("product_orders")
      .select("id, created_at, quantity, status, buyer_total_cents, ship_name, ship_email, ship_phone, ship_address, buyer_note, product_id, fulfillment")
      .eq("org_id", orgId)
      .eq("status", "paid")
      .order("created_at", { ascending: false });
    setOrders((data ?? []) as unknown as Order[]);
  };

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("organization_products")
      .select("*")
      .eq("org_id", orgId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    setItems((data ?? []) as Product[]);
    setLoading(false);
  };

  useEffect(() => {
    void load();
    if (canManage) void loadOrders();
    getOrgPaymentStatus({ data: { orgId } })
      .then((r) => setPayoutsReady(!!r.ready))
      .catch(() => setPayoutsReady(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId]);

  const remove = async (id: string) => {
    if (!confirm("Remove this product?")) return;
    const { error } = await supabase.from("organization_products").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setItems((xs) => xs.filter((x) => x.id !== id));
  };

  const buy = (p: Product) => {
    if (p.requires_shipping !== false) setChoosing(p);
    else void startCheckout(p, "ship");
  };

  const startCheckout = async (p: Product, fulfillment: "ship" | "pickup") => {
    setChoosing(null);
    setBuying(p.id);
    const pre = openExternalWindow();
    try {
      const res = await createProductCheckout({
        data: { productId: p.id, quantity: 1, returnOrigin: window.location.origin, fulfillment },
      });
      if (res?.url) navigateExternal(res.url, pre);
      else closeExternalWindow(pre);
    } catch (e) {
      closeExternalWindow(pre);
      toast.error(e instanceof Error ? e.message : "Could not start checkout");
    } finally {
      setBuying(null);
    }
  };

  const listed = canManage ? items : items.filter((i) => i.is_active);
  const categories = Array.from(new Set(listed.map((i) => i.category?.trim()).filter((c): c is string => !!c))).sort();
  const activeCategory = category === "All" || categories.includes(category) ? category : "All";
  const visible = activeCategory === "All" ? listed : listed.filter((i) => i.category?.trim() === activeCategory);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-lg font-bold text-foreground">
          <ShoppingBag className="h-5 w-5 text-primary" /> {title}
        </h3>
        {canManage && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setShowOrders((v) => !v); void loadOrders(); }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-hover"
            >
              <Package className="h-3.5 w-3.5" /> Orders{orders.length ? ` (${orders.length})` : ""}
            </button>
            <button
              onClick={() => setEditing("new")}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" /> Add product
            </button>
          </div>
        )}
      </div>

      {canManage && showOrders && (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <div className="text-sm font-bold text-foreground">Orders to ship</div>
          {orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No paid orders yet.</p>
          ) : (
            orders.map((o) => {
              const p = items.find((i) => i.id === o.product_id);
              const addr = formatAddress(o.ship_address);
              return (
                <div key={o.id} className="rounded-xl border border-border p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {p?.name ?? "Product"} × {o.quantity}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(o.created_at).toLocaleDateString()} · {money(o.buyer_total_cents)}
                    </span>
                  </div>
                  <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                    <div>{o.ship_name ?? "Buyer"}{o.ship_email ? ` · ${o.ship_email}` : ""}{o.ship_phone ? ` · ${o.ship_phone}` : ""}</div>
                    {o.fulfillment === "pickup" ? (
                      <div className="font-semibold text-foreground">Local pickup</div>
                    ) : addr ? <div>{addr}</div> : <div>No shipping address on file (digital item).</div>}
                    {o.buyer_note && <div className="italic">Note: {o.buyer_note}</div>}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}


      {canManage && payoutsReady === false && (
        <div className="rounded-xl border border-dashed border-border bg-muted/40 p-4 text-sm text-muted-foreground">
          Payouts are not connected yet, so buyers cannot check out. Set up payouts from your dashboard to start selling.
        </div>
      )}

      {choosing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4" onClick={() => setChoosing(null)}>
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="text-base font-bold text-foreground">How do you want to get it?</div>
              <button onClick={() => setChoosing(null)} className="rounded-full p-1 text-muted-foreground hover:bg-hover"><X className="h-4 w-4" /></button>
            </div>
            <button onClick={() => startCheckout(choosing, "ship")} className="flex w-full items-start gap-3 rounded-xl border border-border p-3 text-left hover:bg-hover">
              <Truck className="mt-0.5 h-5 w-5 text-primary" />
              <span><span className="block text-sm font-semibold text-foreground">Ship</span><span className="text-xs text-muted-foreground">Enter your address at checkout.</span></span>
            </button>
            <button onClick={() => startCheckout(choosing, "pickup")} className="flex w-full items-start gap-3 rounded-xl border border-border p-3 text-left hover:bg-hover">
              <MapPin className="mt-0.5 h-5 w-5 text-primary" />
              <span><span className="block text-sm font-semibold text-foreground">Pick up</span><span className="text-xs text-muted-foreground">{choosing.pickup_address?.trim() || "Arrange pickup with the seller. No address needed at checkout."}</span></span>
            </button>
          </div>
        </div>
      )}

      {viewing && (
        <ProductGallery product={viewing} onClose={() => setViewing(null)} />
      )}

      {editing && (
        <ProductForm
          orgId={orgId}
          initial={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={() => { setEditing(null); void load(); }}
        />
      )}

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 py-12 text-center text-sm text-muted-foreground">
          {canManage ? "No products yet. Add your first one." : "Nothing for sale yet."}
        </div>
      ) : (
        <>
        {categories.length > 0 && (
          <div className="flex gap-5 overflow-x-auto pb-1">
            {["All", ...categories].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`min-h-[36px] shrink-0 border-b-2 px-1 py-1.5 text-sm font-medium transition ${activeCategory === c ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3">
          {visible.map((p) => (
            <div key={p.id} className="group">
              <button type="button" onClick={() => setViewing(p)} aria-label={`View ${p.name} photos`} className="relative block aspect-square w-full overflow-hidden bg-secondary">
                {p.image_url ? (
                  <Img src={p.image_url} alt={p.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" loading="lazy" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <ShoppingBag className="h-8 w-8 text-muted-foreground/50" />
                  </div>
                )}
                {productImages(p).length > 1 && (
                  <span className="absolute bottom-2 right-2 rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-medium text-foreground">+{productImages(p).length - 1}</span>
                )}
              </button>
              <div className="pt-3">
                <div className="line-clamp-1 text-[15px] font-medium text-foreground">{p.name}</div>
                <div className="mt-1 text-[15px] font-medium text-foreground">{money(p.price_cents)}</div>
                {p.description && <p className="mt-1 line-clamp-3 break-words text-sm leading-snug text-muted-foreground">{p.description}</p>}
                <button
                  onClick={() => buy(p)}
                  disabled={buying === p.id || payoutsReady === false}
                  className="mt-3 w-full rounded-full bg-foreground px-3 py-2 text-xs font-semibold text-background disabled:opacity-50"
                >
                  {buying === p.id ? "Starting checkout…" : payoutsReady === false ? "Not available" : "Buy now"}
                </button>
                {canManage && (
                  <div className="mt-2 flex gap-2">
                    <button onClick={() => setEditing(p)} className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground">
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button onClick={() => remove(p.id)} aria-label="Delete product" className="inline-flex items-center justify-center rounded-full border border-border px-2.5 py-1.5 text-xs text-destructive">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        </>
      )}
    </div>
  );
}

function ProductForm({
  orgId,
  initial,
  onCancel,
  onSaved,
}: {
  orgId: string;
  initial: Product | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [productCategory, setProductCategory] = useState(initial?.category ?? "");
  const [price, setPrice] = useState(initial ? (initial.price_cents / 100).toFixed(2) : "");
  const [inventory, setInventory] = useState(initial?.inventory != null ? String(initial.inventory) : "");
  const [images, setImages] = useState<string[]>(initial ? productImages(initial).slice(0, MAX_PRODUCT_IMAGES) : []);
  const [active, setActive] = useState(initial?.is_active ?? true);
  const [needsShipping, setNeedsShipping] = useState(initial?.requires_shipping ?? true);
  const [pickupAddress, setPickupAddress] = useState(initial?.pickup_address ?? "");
  const [contactEmail, setContactEmail] = useState(initial?.contact_email ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const cents = Math.round(parseFloat(price || "0") * 100);
    if (!name.trim()) return toast.error("Add a product name");
    if (!cents || cents < 100) return toast.error("Price must be at least $1.00");
    setSaving(true);
    const payload = {
      org_id: orgId,
      name: name.trim(),
      description: description.trim() || null,
      category: productCategory.trim() || null,
      price_cents: cents,
      image_url: images[0] ?? null,
      images: images.slice(0, MAX_PRODUCT_IMAGES),
      inventory: inventory.trim() === "" ? null : Math.max(0, parseInt(inventory, 10) || 0),
      is_active: active,
      requires_shipping: needsShipping,
      pickup_address: pickupAddress.trim() || null,
      contact_email: contactEmail.trim() || null,
    };
    const { error } = initial
      ? await supabase.from("organization_products").update(payload).eq("id", initial.id)
      : await supabase.from("organization_products").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(initial ? "Product updated" : "Product added");
    onSaved();
  };

  const inputCls =
    "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none";

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-bold text-foreground">{initial ? "Edit product" : "New product"}</div>
        <button onClick={onCancel} className="rounded-full p-1 text-muted-foreground hover:bg-hover"><X className="h-4 w-4" /></button>
      </div>
      <input className={inputCls} placeholder="Product name" value={name} onChange={(e) => setName(e.target.value)} />
      <input className={inputCls} placeholder="Category (e.g. Apparel, Prints)" value={productCategory} onChange={(e) => setProductCategory(e.target.value)} />
      <textarea className={inputCls} rows={3} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <input className={inputCls} inputMode="decimal" placeholder="Price you net (e.g. 25.00)" value={price} onChange={(e) => setPrice(e.target.value)} />
        <input className={inputCls} inputMode="numeric" placeholder="Inventory (blank = unlimited)" value={inventory} onChange={(e) => setInventory(e.target.value)} />
      </div>
      <div className="space-y-2">
        <div className="text-xs font-medium text-muted-foreground">Photos ({images.length}/{MAX_PRODUCT_IMAGES}). The first photo is the cover.</div>
        {images.length > 0 && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {images.map((url, i) => (
              <div key={url + i} className="relative aspect-square overflow-hidden rounded-lg bg-secondary">
                <Img src={url} alt={`Product photo ${i + 1}`} className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-1 top-1 rounded-full bg-background/90 px-1.5 text-[10px] font-semibold text-foreground">Cover</span>}
                <div className="absolute bottom-1 right-1 flex gap-1">
                  {i > 0 && (
                    <button type="button" onClick={() => setImages((l) => { const n = [...l]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })} aria-label="Move photo earlier" className="rounded-full bg-background/90 p-1 text-foreground"><ChevronLeft className="h-3 w-3" /></button>
                  )}
                  {i < images.length - 1 && (
                    <button type="button" onClick={() => setImages((l) => { const n = [...l]; [n[i], n[i + 1]] = [n[i + 1], n[i]]; return n; })} aria-label="Move photo later" className="rounded-full bg-background/90 p-1 text-foreground"><ChevronRight className="h-3 w-3" /></button>
                  )}
                  <button type="button" onClick={() => setImages((l) => l.filter((_, k) => k !== i))} aria-label="Remove photo" className="rounded-full bg-background/90 p-1 text-destructive"><X className="h-3 w-3" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
        {images.length < MAX_PRODUCT_IMAGES && (
          <ImageUpload key={images.length} value="" onChange={(url) => url && setImages((l) => (l.length < MAX_PRODUCT_IMAGES ? [...l, url] : l))} label={images.length ? "Add another photo" : "Upload product photo"} />
        )}
      </div>
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Listed for sale
      </label>
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <input type="checkbox" checked={needsShipping} onChange={(e) => setNeedsShipping(e.target.checked)} /> Physical item (ask the buyer for a shipping address)
      </label>
      {needsShipping && (
        <input className={inputCls} placeholder="Pickup address (optional, lets buyers choose pick up)" value={pickupAddress} onChange={(e) => setPickupAddress(e.target.value)} />
      )}
      <input className={inputCls} type="email" placeholder="Contact email for buyer questions (optional)" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
      <p className="text-[11px] text-muted-foreground">
        Buyers pay the platform fee and card processing on top, so you receive the price you set.
      </p>
      <div className="flex gap-2">
        <button onClick={save} disabled={saving} className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">
          {saving ? "Saving…" : "Save product"}
        </button>
        <button onClick={onCancel} className="rounded-full border border-border px-4 py-2 text-xs font-semibold text-foreground">Cancel</button>
      </div>
    </div>
  );
}

function ProductGallery({ product, onClose }: { product: Product; onClose: () => void }) {
  const imgs = productImages(product);
  const [idx, setIdx] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);
  const go = (d: number) => setIdx((i) => (imgs.length ? (i + d + imgs.length) % imgs.length : 0));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 p-4" onClick={onClose}>
      <div role="dialog" aria-label={product.name} className="w-full max-w-lg space-y-3 rounded-2xl border border-border bg-card p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 truncate text-base font-semibold text-foreground">{product.name}</div>
          <button onClick={onClose} aria-label="Close" className="shrink-0 rounded-full p-1 text-muted-foreground"><X className="h-4 w-4" /></button>
        </div>
        <div
          className="relative aspect-square w-full overflow-hidden bg-secondary"
          onTouchStart={(e) => setTouchX(e.touches[0]?.clientX ?? null)}
          onTouchEnd={(e) => {
            const end = e.changedTouches[0]?.clientX;
            if (touchX != null && end != null && Math.abs(end - touchX) > 40) go(end < touchX ? 1 : -1);
            setTouchX(null);
          }}
        >
          {imgs.length ? (
            <Img src={imgs[idx]} alt={`${product.name} photo ${idx + 1}`} className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full w-full items-center justify-center"><ShoppingBag className="h-10 w-10 text-muted-foreground/50" /></div>
          )}
          {imgs.length > 1 && (
            <>
              <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-background/90 p-2 text-foreground"><ChevronLeft className="h-4 w-4" /></button>
              <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-background/90 p-2 text-foreground"><ChevronRight className="h-4 w-4" /></button>
            </>
          )}
        </div>
        {imgs.length > 1 && (
          <div className="flex gap-2 overflow-x-auto">
            {imgs.map((u, i) => (
              <button key={u + i} type="button" onClick={() => setIdx(i)} aria-label={`Show photo ${i + 1}`} className={`h-14 w-14 shrink-0 overflow-hidden border-2 ${i === idx ? "border-foreground" : "border-transparent"}`}>
                <Img src={u} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
        <div className="text-[15px] font-medium text-foreground">{money(product.price_cents)}</div>
        {product.description && <p className="whitespace-pre-line break-words text-sm text-muted-foreground">{product.description}</p>}
      </div>
    </div>
  );
}
