import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CalendarDays, MessageCircle, Minus, Package, Plus, Store, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { BrandMark } from "@/components/brand-mark";
import { LangToggle } from "@/components/lang-toggle";
import { OwnerLoading } from "@/components/shop-skeleton";
import { PageLoader } from "@/components/page-loader";
import { signOut } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { statusText, t, useLang } from "@/lib/i18n";
import { parseSpreadsheet, type PreviewRow } from "@/lib/import-sheet";
import { parseOwnerChat, replyForIntent, type ChatIntent } from "@/lib/owner-chat";
import {
  addBatch,
  applyStockChange,
  claimOwner,
  deleteMedicine,
  saveExpiryDates,
  saveImport,
  saveMedicine,
  saveShop,
  saveStockQuantities,
  setStockStatus,
  writeOffExpired,
} from "@/lib/pharmacy-api";
import {
  CATEGORIES,
  availableQuantity,
  batchLife,
  expiryAlerts,
  formatExpiry,
  kolkataToday,
  nearestSellableExpiry,
  stockStatus,
  type Category,
  type Medicine,
  type OwnerCatalog,
  type StockStatus,
} from "@/lib/pharmacy";
import { usePharmacy } from "@/lib/pharmacy-store";
import { fileToPhotoDataUrl } from "@/lib/photo";

export const Route = createFileRoute("/owner/")({
  pendingComponent: () => <PageLoader stock />,
  component: OwnerHome,
});

type Tab = "today" | "medicines" | "import" | "shop";

function OwnerHome() {
  const { user, isPending } = useCurrentUserState();
  const navigate = useNavigate();
  const lang = useLang((s) => s.lang);
  const shop = usePharmacy((s) => s.shop);
  const loadOwner = usePharmacy((s) => s.loadOwner);
  const isOwner = usePharmacy((s) => s.isOwner);
  const [tab, setTab] = useState<Tab>("today");
  const [chatOpen, setChatOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null);

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      void navigate({ to: "/login" });
      return;
    }
    void (async () => {
      const claimed = await claimOwner();
      if (!claimed.ok) {
        setBlocked(claimed.error);
        setReady(true);
        return;
      }
      await loadOwner();
      setReady(true);
    })();
  }, [isPending, user, navigate, loadOwner]);

  if (isPending || !ready) {
    return <OwnerLoading />;
  }

  if (blocked || !isOwner) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
        <p className="text-sm text-danger">{blocked ?? t(lang, "notOwner")}</p>
        <Link to="/" className="mt-4 inline-flex h-12 items-center text-sm font-medium text-emerald">
          {t(lang, "backToShop")}
        </Link>
      </main>
    );
  }

  const title = chatOpen ? t(lang, "chat") : tab === "medicines" ? t(lang, "medicines") : tab === "import" ? t(lang, "import") : tab === "shop" ? t(lang, "shop") : t(lang, "today");

  return (
    <main className="mx-auto min-h-screen max-w-lg bg-paper pb-36">
      <header className="sticky top-0 z-20 bg-emerald-deep px-4 pt-4 pb-4 text-surface">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark size="sm" tone="plain" />
            <div className="min-w-0">
              <p className="font-display text-lg leading-tight font-medium">{shop.name}</p>
              <p className="mt-1 text-xs text-mint">
                {t(lang, "ownerDashboard")}
                {shop.sampleData ? " · demo" : ""}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LangToggle />
            <Link to="/" className="inline-flex h-11 shrink-0 items-center rounded-full border border-mint-deep bg-emerald px-4 text-sm font-semibold text-surface">
              {t(lang, "shop")}
            </Link>
          </div>
        </div>
        <h1 className="mt-4 text-2xl font-medium text-surface">{title}</h1>
      </header>
      <div className="px-4 pt-4">
        {chatOpen ? <OwnerChat onClose={() => setChatOpen(false)} /> : null}
        {!chatOpen && tab === "today" ? <Today onChat={() => setChatOpen(true)} onMedicines={() => setTab("medicines")} /> : null}
        {!chatOpen && tab === "medicines" ? <MedicinesSheet /> : null}
        {!chatOpen && tab === "import" ? <ImportSheet /> : null}
        {!chatOpen && tab === "shop" ? <ShopSheet /> : null}
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper px-2 pt-2 pb-3">
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          <TabButton current={tab} id="today" onPick={(id) => { setChatOpen(false); setTab(id); }} icon={CalendarDays} label={t(lang, "today")} />
          <TabButton current={tab} id="medicines" onPick={(id) => { setChatOpen(false); setTab(id); }} icon={Package} label={t(lang, "medicines")} />
          <TabButton current={tab} id="import" onPick={(id) => { setChatOpen(false); setTab(id); }} icon={Upload} label={t(lang, "import")} />
          <TabButton current={tab} id="shop" onPick={(id) => { setChatOpen(false); setTab(id); }} icon={Store} label={t(lang, "shop")} />
        </div>
      </nav>
    </main>
  );
}

function TabButton({
  current,
  id,
  onPick,
  icon: Icon,
  label,
}: {
  current: Tab;
  id: Tab;
  onPick: (t: Tab) => void;
  icon: typeof CalendarDays;
  label: string;
}) {
  const on = current === id;
  return (
    <button
      type="button"
      onClick={() => onPick(id)}
      className={"flex h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-semibold " + (on ? "bg-mint text-emerald-deep" : "text-muted")}
    >
      <Icon className="size-5" aria-hidden />
      {label}
    </button>
  );
}

function useOwnerApply() {
  const applyOwner = usePharmacy((s) => s.applyOwner);
  return (catalog: OwnerCatalog | { error: string }) => {
    if ("error" in catalog) return catalog.error;
    applyOwner(catalog);
    return null;
  };
}

function Today({ onChat, onMedicines }: { onChat: () => void; onMedicines: () => void }) {
  const medicines = usePharmacy((s) => s.medicines);
  const updatedAt = usePharmacy((s) => s.updatedAt);
  const lang = useLang((s) => s.lang);
  const today = kolkataToday();
  const low = medicines.filter((m) => stockStatus(m) === "low");
  const out = medicines.filter((m) => stockStatus(m) === "out");
  const alerts = expiryAlerts(medicines, today);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-medium text-ink">{t(lang, "todayOverview")}</h2>
        <p className="mt-1 text-sm text-muted">{t(lang, "todayHelp")}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Stat label={t(lang, "low")} value={String(low.length)} tone="amber" onClick={onMedicines} />
        <Stat label={t(lang, "out")} value={String(out.length)} tone="danger" onClick={onMedicines} />
        <Stat label={t(lang, "expiringSoon")} value={String(alerts.soon.length)} tone="amber" onClick={onMedicines} />
        <Stat label={t(lang, "expired")} value={String(alerts.expired.length)} tone="danger" onClick={onMedicines} />
      </div>
      <button type="button" onClick={onChat} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald text-sm font-semibold text-surface">
        <MessageCircle className="size-4" aria-hidden />
        {t(lang, "askChat")}
      </button>
      <p className="text-sm text-muted">
        {updatedAt ? `${t(lang, "stockUpdated")} ${updatedAt}. ` : `${t(lang, "stockNever")} `}
        {t(lang, "availabilityNote")}
      </p>
      <WorkList
        title={t(lang, "needsStock")}
        empty={t(lang, "noLowOut")}
        rows={[...out, ...low].map((m) => ({
          key: m.id,
          title: m.brand,
          detail: m.generic,
          badge: statusText(lang, stockStatus(m)),
          tone: stockStatus(m) === "out" ? "danger" : "amber",
        }))}
      />
      <WorkList
        title={t(lang, "expiryWatch")}
        empty={t(lang, "noExpiry")}
        rows={[
          ...alerts.expired.map(({ medicine, batch }) => ({
            key: batch.id,
            title: medicine.brand,
            detail: `${batch.batchNumber} · ${formatExpiry(batch.expiryDate)}`,
            badge: t(lang, "expired"),
            tone: "danger" as const,
          })),
          ...alerts.soon.map(({ medicine, batch }) => ({
            key: batch.id,
            title: medicine.brand,
            detail: `${batch.batchNumber} · ${formatExpiry(batch.expiryDate)}`,
            badge: t(lang, "soon"),
            tone: "amber" as const,
          })),
        ]}
      />
      <button
        type="button"
        onClick={() => {
          void signOut("/login");
        }}
        className="h-11 text-sm font-medium text-muted"
      >
        {t(lang, "signOut")}
      </button>
    </div>
  );
}

function Stat({ label, value, tone, onClick }: { label: string; value: string; tone: "amber" | "danger"; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="rounded-panel border border-line bg-surface px-4 py-4 text-left shadow-card">
      <p className={"text-3xl font-medium tabular-nums " + (tone === "danger" ? "text-danger" : "text-amber")}>{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </button>
  );
}

function WorkList({
  title,
  empty,
  rows,
}: {
  title: string;
  empty: string;
  rows: { key: string; title: string; detail: string; badge: string; tone: "amber" | "danger" }[];
}) {
  return (
    <section className="overflow-hidden rounded-panel border border-line bg-surface shadow-card">
      <h2 className="border-b border-line px-4 py-3 text-lg font-medium text-ink">{title}</h2>
      {rows.length === 0 ? (
        <p className="px-4 py-5 text-sm text-muted">{empty}</p>
      ) : (
        <ul>
          {rows.map((row) => (
            <li key={row.key} className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 last:border-0">
              <span>
                <span className="block font-medium text-ink">{row.title}</span>
                <span className="text-xs text-muted">{row.detail}</span>
              </span>
              <span className={"shrink-0 text-xs font-semibold " + (row.tone === "danger" ? "text-danger" : "text-amber")}>{row.badge}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MedicinesSheet() {
  const medicines = usePharmacy((s) => s.medicines);
  const lang = useLang((s) => s.lang);
  const apply = useOwnerApply();
  const today = kolkataToday();
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [dates, setDates] = useState<Record<string, string>>({});
  const visible = medicines.filter((medicine) => `${medicine.brand} ${medicine.generic}`.toLowerCase().includes(query.trim().toLowerCase()));

  async function mark(medicine: Medicine, status: StockStatus) {
    const error = apply(await setStockStatus({ data: { medicineId: medicine.id, status } }));
    setMessage(error);
  }

  async function saveQty() {
    const updates = medicines.flatMap((medicine) =>
      medicine.batches.flatMap((batch) => {
        const raw = drafts[batch.id];
        if (raw === undefined) return [];
        const n = Number(raw);
        if (!Number.isFinite(n)) return [];
        return [{ medicineId: medicine.id, batchId: batch.id, quantity: n }];
      }),
    );
    if (!updates.length) return;
    apply(await saveStockQuantities({ data: updates }));
    setDrafts({});
    setMessage(t(lang, "saved"));
  }

  async function saveDates() {
    const updates = medicines.flatMap((medicine) =>
      medicine.batches.flatMap((batch) => {
        const next = dates[batch.id];
        if (!next || next === batch.expiryDate) return [];
        return [{ medicineId: medicine.id, batchId: batch.id, expiryDate: next }];
      }),
    );
    if (!updates.length) return;
    const error = apply(await saveExpiryDates({ data: updates }));
    if (error) {
      setMessage(error);
      return;
    }
    setDates({});
    setMessage(t(lang, "saved"));
  }

  return (
    <div className="space-y-3 pb-16">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t(lang, "searchBrand")}
        className="h-12 w-full rounded-full border border-line bg-surface px-4 text-sm outline-none focus:border-emerald"
      />
      <button type="button" onClick={() => setAdding((open) => !open)} className="h-12 w-full rounded-full border border-line bg-surface text-sm font-semibold text-ink">
        {adding ? t(lang, "cancel") : t(lang, "addMedicine")}
      </button>
      {adding ? <MedicineForm onDone={() => setAdding(false)} /> : null}
      {visible.map((medicine) => {
        const status = stockStatus(medicine);
        const open = openId === medicine.id;
        return (
          <article key={medicine.id} className="overflow-hidden rounded-panel border border-line bg-surface shadow-card">
            <button type="button" onClick={() => setOpenId(open ? null : medicine.id)} className="w-full px-4 py-3 text-left">
              <p className="font-medium text-ink">{medicine.brand}</p>
              <p className="text-sm text-muted">
                {availableQuantity(medicine, today)} {t(lang, "available")} · {statusText(lang, status)} · {t(lang, "mrp")} ₹{medicine.mrp}
              </p>
              <p className="mt-1 text-xs text-muted">
                {nearestSellableExpiry(medicine, today) ? `${t(lang, "nextExpiry")} ${formatExpiry(nearestSellableExpiry(medicine, today)!)}` : t(lang, "noSellable")}
              </p>
            </button>
            <div className="grid grid-cols-3 gap-2 px-4 pb-3">
              {(["in", "low", "out"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => void mark(medicine, item)}
                  className={"h-12 rounded-full text-sm font-semibold " + (status === item ? "bg-emerald text-surface" : "border border-line bg-paper text-ink")}
                >
                  {item === "in" ? t(lang, "markIn") : item === "low" ? t(lang, "markLow") : t(lang, "markOut")}
                </button>
              ))}
            </div>
            {open ? (
              <div className="border-t border-line px-4 py-3">
                <MedicineForm medicine={medicine} onDone={() => setOpenId(null)} />
                {medicine.batches.map((batch) => {
                  const value = Number(drafts[batch.id] ?? batch.quantity);
                  const life = batchLife(batch, today);
                  return (
                    <div key={batch.id} className="mt-3 border-t border-line pt-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-ink">{batch.batchNumber}</p>
                          <p className="text-xs text-muted">{formatExpiry(batch.expiryDate)}</p>
                        </div>
                        <LifeLabel life={life} />
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Decrease ${medicine.brand} ${batch.batchNumber}`}
                          onClick={() => setDrafts((d) => ({ ...d, [batch.id]: String(Math.max(0, (Number.isFinite(value) ? value : batch.quantity) - 1)) }))}
                          className="grid size-12 place-items-center rounded-full border border-line bg-paper text-ink"
                        >
                          <Minus className="size-5" aria-hidden />
                        </button>
                        <input
                          inputMode="numeric"
                          aria-label={`${medicine.brand} ${batch.batchNumber} quantity`}
                          value={drafts[batch.id] ?? String(batch.quantity)}
                          onChange={(e) => setDrafts((d) => ({ ...d, [batch.id]: e.target.value.replace(/[^\d]/g, "") }))}
                          className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 text-center text-base tabular-nums outline-none focus:border-emerald"
                        />
                        <button
                          type="button"
                          aria-label={`Increase ${medicine.brand} ${batch.batchNumber}`}
                          onClick={() => setDrafts((d) => ({ ...d, [batch.id]: String((Number.isFinite(value) ? value : batch.quantity) + 1) }))}
                          className="grid size-12 place-items-center rounded-full border border-line bg-paper text-ink"
                        >
                          <Plus className="size-5" aria-hidden />
                        </button>
                      </div>
                      <input
                        type="date"
                        value={dates[batch.id] ?? batch.expiryDate}
                        onChange={(e) => setDates((current) => ({ ...current, [batch.id]: e.target.value }))}
                        className="mt-2 h-12 w-full rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-emerald"
                      />
                    </div>
                  );
                })}
                <AddBatchForm medicine={medicine} />
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm(`${t(lang, "delete")} ${medicine.brand}?`)) return;
                    void deleteMedicine({ data: medicine.id }).then((catalog) => apply(catalog));
                  }}
                  className="mt-3 h-12 w-full rounded-full border border-line text-sm font-semibold text-danger"
                >
                  {t(lang, "delete")}
                </button>
              </div>
            ) : null}
          </article>
        );
      })}
      <div className="sticky bottom-24 z-10 space-y-2 bg-paper pt-2">
        <button type="button" onClick={() => void saveQty()} className="h-12 w-full rounded-full bg-emerald text-sm font-semibold text-surface">
          {t(lang, "saveStock")}
        </button>
        <button type="button" onClick={() => void saveDates()} className="h-12 w-full rounded-full border border-line bg-surface text-sm font-semibold text-ink">
          {t(lang, "save")} {t(lang, "expiryDate")}
        </button>
      </div>
      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </div>
  );
}

function MedicineForm({ medicine, onDone }: { medicine?: Medicine; onDone: () => void }) {
  const lang = useLang((s) => s.lang);
  const apply = useOwnerApply();
  const [brand, setBrand] = useState(medicine?.brand ?? "");
  const [generic, setGeneric] = useState(medicine?.generic ?? "");
  const [manufacturer, setManufacturer] = useState(medicine?.manufacturer ?? "");
  const [category, setCategory] = useState<Category>(medicine?.category ?? "OTC");
  const [mrp, setMrp] = useState(String(medicine?.mrp ?? ""));
  const [lowLimit, setLowLimit] = useState(String(medicine?.lowLimit ?? "0"));
  const [prescription, setPrescription] = useState(Boolean(medicine?.prescription));
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      apply(
        await saveMedicine({
          data: {
            id: medicine?.id,
            brand,
            generic,
            manufacturer,
            category,
            mrp: Number(mrp),
            prescription,
            lowLimit: Number(lowLimit),
          },
        }),
      );
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-3 rounded-panel border border-line bg-paper p-4">
      <Field label={t(lang, "brand")} value={brand} onChange={setBrand} />
      <Field label={t(lang, "generic")} value={generic} onChange={setGeneric} />
      <Field label={t(lang, "manufacturer")} value={manufacturer} onChange={setManufacturer} />
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-ink">{t(lang, "category")}</span>
        <select value={category} onChange={(e) => setCategory(e.target.value as Category)} className="h-12 w-full rounded-xl border border-line bg-surface px-3 text-sm">
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      <Field label={t(lang, "mrp")} value={mrp} onChange={setMrp} />
      <Field label={t(lang, "lowLimit")} value={lowLimit} onChange={setLowLimit} />
      <label className="flex h-12 items-center gap-2 text-sm font-medium text-ink">
        <input type="checkbox" checked={prescription} onChange={(e) => setPrescription(e.target.checked)} />
        {t(lang, "prescription")}
      </label>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <button type="submit" className="h-12 w-full rounded-full bg-emerald text-sm font-semibold text-surface">
        {t(lang, "save")}
      </button>
    </form>
  );
}

function AddBatchForm({ medicine }: { medicine: Medicine }) {
  const lang = useLang((s) => s.lang);
  const apply = useOwnerApply();
  const [batchNumber, setBatchNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [quantity, setQuantity] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const error = apply(
      await addBatch({
        data: { medicineId: medicine.id, batchNumber, expiryDate, quantity: Number(quantity), mrp: medicine.mrp },
      }),
    );
    if (error) {
      setMessage(error);
      return;
    }
    setBatchNumber("");
    setExpiryDate("");
    setQuantity("");
    setMessage(t(lang, "saved"));
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="mt-3 space-y-2">
      <Field label={t(lang, "batchNumber")} value={batchNumber} onChange={setBatchNumber} />
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-ink">{t(lang, "expiryDate")}</span>
        <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="h-12 w-full rounded-xl border border-line bg-surface px-3 text-sm" />
      </label>
      <Field label={t(lang, "quantity")} value={quantity} onChange={setQuantity} />
      <button type="submit" className="h-12 w-full rounded-full border border-line bg-surface text-sm font-semibold">
        {t(lang, "addBatch")}
      </button>
      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </form>
  );
}

function ImportSheet() {
  const medicines = usePharmacy((s) => s.medicines);
  const lang = useLang((s) => s.lang);
  const apply = useOwnerApply();
  const [rows, setRows] = useState<PreviewRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setMessage(null);
    try {
      setRows(await parseSpreadsheet(file, medicines.map((item) => item.brand)));
    } catch {
      setMessage("Could not read that file. Use CSV or Excel.");
    }
  }

  async function confirm() {
    const valid = rows.filter((row) => !row.error);
    if (!valid.length) {
      setMessage("No valid rows to save.");
      return;
    }
    const error = apply(await saveImport({ data: valid }));
    if (error) {
      setMessage(error);
      return;
    }
    setRows([]);
    setMessage(t(lang, "saved"));
  }

  return (
    <div className="space-y-4 pb-8">
      <p className="text-sm text-muted">{t(lang, "importHelp")}</p>
      <label className="flex h-12 items-center justify-center rounded-full border border-line bg-surface text-sm font-semibold text-ink">
        {t(lang, "chooseFile")}
        <input
          type="file"
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
      </label>
      {rows.length ? (
        <div className="overflow-hidden rounded-panel border border-line bg-surface shadow-card">
          <p className="border-b border-line px-4 py-3 text-sm font-medium text-ink">
            {t(lang, "preview")} · {rows.length}
          </p>
          <div className="max-h-80 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-mint text-emerald-deep">
                <tr>
                  <th className="px-3 py-2 font-semibold">{t(lang, "brand")}</th>
                  <th className="px-3 py-2 font-semibold">{t(lang, "batchNumber")}</th>
                  <th className="px-3 py-2 font-semibold">{t(lang, "expiryDate")}</th>
                  <th className="px-3 py-2 font-semibold">{t(lang, "quantity")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={`${row.line}-${row.brand}`} className="border-t border-line">
                    <td className="px-3 py-2 font-medium text-ink">
                      {row.brand || "—"}
                      {row.error ? <span className="mt-1 block text-danger">{row.error}</span> : null}
                    </td>
                    <td className="px-3 py-2 text-muted">{row.batchNumber}</td>
                    <td className="px-3 py-2 text-muted">{row.expiryDate}</td>
                    <td className="px-3 py-2 text-muted">{row.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
      {rows.length ? (
        <button type="button" onClick={() => void confirm()} className="h-12 w-full rounded-full bg-emerald text-sm font-semibold text-surface">
          {t(lang, "confirmImport")}
        </button>
      ) : null}
      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </div>
  );
}

function ShopSheet() {
  const shop = usePharmacy((s) => s.shop);
  const lang = useLang((s) => s.lang);
  const apply = useOwnerApply();
  const [name, setName] = useState(shop.name);
  const [city, setCity] = useState(shop.city);
  const [address, setAddress] = useState(shop.address);
  const [phone, setPhone] = useState(shop.phoneDisplay);
  const [hours, setHours] = useState(shop.hours);
  const [maps, setMaps] = useState(shop.maps);
  const [licenceHolder, setLicenceHolder] = useState(shop.licenceHolder);
  const [licences, setLicences] = useState(shop.licences.map((item) => `${item.form} | ${item.number}`).join("\n"));
  const [pharmacistName, setPharmacistName] = useState(shop.pharmacist.name);
  const [qualification, setQualification] = useState(shop.pharmacist.qualification);
  const [registration, setRegistration] = useState(shop.pharmacist.registration);
  const [pharmacistPhoto, setPharmacistPhoto] = useState<string | undefined>();
  const [interiorPhoto, setInteriorPhoto] = useState<string | undefined>();
  const [message, setMessage] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      apply(
        await saveShop({
          data: {
            name,
            city,
            address,
            phone,
            hours,
            maps,
            licenceHolder,
            licences: licences
              .split("\n")
              .map((line) => line.split("|").map((part) => part.trim()))
              .filter((parts) => parts[0] && parts[1])
              .map((parts) => ({ form: parts[0]!, number: parts[1]! })),
            pharmacistName,
            pharmacistQualification: qualification,
            pharmacistRegistration: registration,
            pharmacistPhoto,
            interiorPhoto,
          },
        }),
      );
      setMessage(t(lang, "saved"));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save shop details.");
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-3 pb-8">
      <Field label={t(lang, "shop")} value={name} onChange={setName} />
      <Field label="City" value={city} onChange={setCity} />
      <Field label={t(lang, "address")} value={address} onChange={setAddress} />
      <Field label={t(lang, "phone")} value={phone} onChange={setPhone} />
      <Field label={t(lang, "hours")} value={hours} onChange={setHours} />
      <Field label="Maps link" value={maps} onChange={setMaps} />
      <Field label={t(lang, "licenceHolder")} value={licenceHolder} onChange={setLicenceHolder} />
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-ink">{t(lang, "licences")}</span>
        <textarea value={licences} onChange={(e) => setLicences(e.target.value)} className="min-h-24 w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm" />
      </label>
      <Field label={t(lang, "pharmacist")} value={pharmacistName} onChange={setPharmacistName} />
      <Field label="Qualification" value={qualification} onChange={setQualification} />
      <Field label="Registration" value={registration} onChange={setRegistration} />
      <label className="block text-sm font-medium text-ink">
        {t(lang, "photo")}
        <input
          type="file"
          accept="image/*"
          className="mt-2 block w-full text-sm"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            void fileToPhotoDataUrl(file).then(setPharmacistPhoto).catch((err: unknown) => setMessage(err instanceof Error ? err.message : "Could not read photo."));
          }}
        />
      </label>
      <label className="block text-sm font-medium text-ink">
        {t(lang, "interior")}
        <input
          type="file"
          accept="image/*"
          className="mt-2 block w-full text-sm"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            void fileToPhotoDataUrl(file).then(setInteriorPhoto).catch((err: unknown) => setMessage(err instanceof Error ? err.message : "Could not read photo."));
          }}
        />
      </label>
      <button type="submit" className="h-12 w-full rounded-full bg-emerald text-sm font-semibold text-surface">
        {t(lang, "saveShop")}
      </button>
      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </form>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} className="h-12 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink outline-none focus:border-emerald" />
    </label>
  );
}

function LifeLabel({ life }: { life: "ok" | "soon" | "expired" }) {
  const lang = useLang((s) => s.lang);
  const label = life === "ok" ? t(lang, "inDate") : life === "soon" ? t(lang, "soon") : t(lang, "expired");
  const tone = life === "ok" ? "text-emerald" : life === "soon" ? "text-amber" : "text-danger";
  return <span className={"text-xs font-semibold " + tone}>{label}</span>;
}

const QUICK = ["Today summary", "What's low?", "What's out?", "What's expiring?", "What's expired?"];

function OwnerChat({ onClose }: { onClose: () => void }) {
  const medicines = usePharmacy((s) => s.medicines);
  const apply = useOwnerApply();
  const lang = useLang((s) => s.lang);
  const [lines, setLines] = useState<{ role: "user" | "bot"; text: string }[]>([
    { role: "bot", text: "Ask what’s low, out, or expiring. Or type a stock change like “Crocin 40”." },
  ]);
  const [text, setText] = useState("");
  const [pending, setPending] = useState<ChatIntent | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [lines, pending]);

  function push(role: "user" | "bot", message: string) {
    setLines((current) => [...current, { role, text: message }]);
  }

  function ask(value: string) {
    const intent = parseOwnerChat(value, medicines);
    push("user", value);
    push("bot", replyForIntent(intent, medicines));
    setPending(intent.kind === "stock" || intent.kind === "writeoff" ? intent : null);
  }

  function onSend(e: FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    setText("");
    ask(value);
  }

  async function confirm() {
    if (!pending) return;
    if (pending.kind === "writeoff") {
      apply(await writeOffExpired({ data: null }));
      push("bot", "Expired batches written off. Customers will not see those packs as available.");
    } else if (pending.kind === "stock") {
      apply(await applyStockChange({ data: { medicineId: pending.medicine.id, amount: pending.amount, mode: pending.mode } }));
      push("bot", `${pending.medicine.brand} is updated. The public site now shows the new status.`);
    }
    setPending(null);
  }

  return (
    <div className="flex min-h-[70vh] flex-col">
      <button type="button" onClick={onClose} className="mb-3 h-11 text-left text-sm font-medium text-emerald">
        {t(lang, "today")}
      </button>
      <div className="flex-1 space-y-2 pb-3">
        {lines.map((line, i) => (
          <p
            key={i}
            className={"max-w-sm whitespace-pre-line rounded-2xl px-3 py-2 text-sm shadow-card " + (line.role === "bot" ? "border border-line bg-surface text-ink" : "ml-auto bg-emerald text-surface")}
          >
            {line.text}
          </p>
        ))}
        <div ref={endRef} />
      </div>
      <div className="sticky bottom-24 z-10 space-y-2 bg-paper pt-2">
        {pending ? (
          <div className="space-y-2">
            <button type="button" onClick={() => void confirm()} className="h-12 w-full rounded-full bg-emerald text-sm font-semibold text-surface">
              {t(lang, "confirm")}
            </button>
            <button
              type="button"
              onClick={() => {
                setPending(null);
                push("bot", "Cancelled.");
              }}
              className="h-12 w-full rounded-full border border-line bg-surface text-sm font-semibold"
            >
              {t(lang, "cancel")}
            </button>
          </div>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {QUICK.map((item) => (
              <button key={item} type="button" onClick={() => ask(item)} className="h-11 shrink-0 rounded-full border border-line bg-surface px-3 text-sm font-medium text-ink">
                {item}
              </button>
            ))}
          </div>
        )}
        <form onSubmit={onSend} className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What's low? or Crocin 40"
            className="h-12 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-sm outline-none focus:border-emerald"
          />
          <button type="submit" className="h-12 shrink-0 rounded-full bg-emerald px-4 text-sm font-semibold text-surface">
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
