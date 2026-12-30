import { createFileRoute } from "@tanstack/react-router";
import {
  Baby,
  ChevronRight,
  Clock3,
  HeartPulse,
  Leaf,
  MapPin,
  MessageCircle,
  Phone,
  Pill,
  Search,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { useMemo, useState } from "react";
import { PageLoader } from "@/components/page-loader";
import { ShopQr } from "@/components/shop-qr";
import { SiteHeader } from "@/components/site-header";
import { statusText, t, useLang, type CopyKey } from "@/lib/i18n";
import { getPublicCatalog } from "@/lib/pharmacy-api";
import { CATEGORIES, formatUpdatedOn, type Category, type StockStatus } from "@/lib/pharmacy";
import { usePharmacy } from "@/lib/pharmacy-store";

export const Route = createFileRoute("/")({
  loader: () => getPublicCatalog(),
  pendingComponent: PageLoader,
  component: Home,
});

const CATEGORY_META: Record<Category, { icon: typeof Leaf; help: CopyKey }> = {
  Ayurvedic: { icon: Leaf, help: "catAyurvedic" },
  Prescription: { icon: Stethoscope, help: "catPrescription" },
  OTC: { icon: Pill, help: "catOtc" },
  "Baby Care": { icon: Baby, help: "catBaby" },
  Wellness: { icon: HeartPulse, help: "catWellness" },
};

function Home() {
  const loaded = Route.useLoaderData();
  const shop = usePharmacy((s) => s.shop);
  const stored = usePharmacy((s) => s.publicMedicines);
  const updatedAt = usePharmacy((s) => s.updatedAt);
  const ready = usePharmacy((s) => s.ready);
  const lang = useLang((s) => s.lang);
  const medicines = stored.length ? stored : loaded.medicines;
  const profile = ready ? shop : loaded.shop;
  const stamp = ready ? updatedAt : formatUpdatedOn(loaded.stockUpdatedOn);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "All">("All");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return medicines.filter((m) => {
      if (category !== "All" && m.category !== category) return false;
      if (!q) return true;
      return `${m.brand} ${m.generic} ${m.manufacturer}`.toLowerCase().includes(q);
    });
  }, [medicines, query, category]);

  function pickCategory(next: Category | "All") {
    setCategory(next);
    document.getElementById("medicines")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div id="top" className="min-h-screen bg-paper">
      {profile.sampleData ? (
        <p className="bg-emerald-deep px-4 py-2 text-center text-xs font-medium tracking-wide text-mint">{t(lang, "sampleBanner")}</p>
      ) : null}
      <SiteHeader />

      <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <section id="about" className="grid items-center gap-6 py-6 md:grid-cols-2 md:gap-10 md:py-10">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-medium text-emerald">
              <Clock3 className="size-4" aria-hidden />
              {t(lang, "openToday")} · {profile.hours}
            </p>
            <h1 className="mt-3 text-4xl leading-none font-medium tracking-tight text-ink sm:text-5xl">
              {profile.name}, {t(lang, "heroTitle")}
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
              {profile.city}. {t(lang, "intro")}
            </p>
            <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-ink">
              <MapPin className="mt-0.5 size-4 shrink-0 text-emerald" aria-hidden />
              {profile.address}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-md">
              <a href={`tel:${profile.phoneTel}`} className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-emerald text-sm font-semibold text-surface shadow-card">
                <Phone className="size-4" aria-hidden />
                <span>
                  <span className="block text-xs font-medium text-mint">{t(lang, "callUs")}</span>
                  {profile.phoneDisplay}
                </span>
              </a>
              <a
                href={profile.maps}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border border-line bg-surface text-sm font-semibold text-ink shadow-card"
              >
                <MapPin className="size-4 text-emerald" aria-hidden />
                <span>
                  <span className="block text-xs font-medium text-muted">{t(lang, "directions")}</span>
                  {t(lang, "viewOnMap")}
                </span>
              </a>
            </div>
          </div>
          <img src={profile.interior} alt={`${profile.name} interior`} className="aspect-4/3 w-full rounded-panel object-cover shadow-card" />
        </section>

        <section id="pharmacist" className="overflow-hidden rounded-panel bg-surface shadow-card">
          <div className="grid md:grid-cols-[0.9fr_1.1fr]">
            <img src={profile.pharmacist.photo} alt={profile.pharmacist.name} className="h-64 w-full object-cover object-top md:h-full" />
            <div className="flex flex-col justify-center p-5 sm:p-7">
              <p className="text-xs font-semibold tracking-widest text-emerald uppercase">{t(lang, "meetPharmacist")}</p>
              <h2 className="mt-2 text-3xl font-medium text-ink">{profile.pharmacist.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t(lang, "pharmacistHelp")}</p>
              <div className="mt-5 rounded-card bg-mint px-4 py-3">
                <p className="text-sm font-semibold text-emerald-deep">
                  {profile.pharmacist.qualification} · {t(lang, "registeredPharmacist")}
                </p>
                <p className="mt-1 text-sm text-ink">{profile.pharmacist.registration}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-4 rounded-panel border border-line bg-surface p-5 shadow-card">
          <p className="text-xs font-medium tracking-wide text-muted uppercase">
            {t(lang, "licences")}
            {profile.sampleData ? " · demo" : ""}
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {profile.licences.map((licence) => (
              <li key={licence.id} className="flex justify-between gap-3">
                <span className="text-muted">{licence.form}</span>
                <span className="font-medium text-ink">{licence.number}</span>
              </li>
            ))}
            <li className="flex justify-between gap-3">
              <span className="text-muted">{t(lang, "licenceHolder")}</span>
              <span className="font-medium text-ink">{profile.licenceHolder}</span>
            </li>
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="text-center text-sm font-semibold tracking-widest text-emerald uppercase">{t(lang, "exploreCategories")}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {CATEGORIES.map((item) => {
              const meta = CATEGORY_META[item];
              const Icon = meta.icon;
              const active = category === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => pickCategory(item)}
                  className={
                    "flex min-h-28 flex-col items-start rounded-card border p-4 text-left shadow-card " +
                    (active ? "border-emerald bg-mint" : "border-line bg-surface")
                  }
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-mint text-emerald">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="mt-3 text-sm font-semibold text-ink">{item}</span>
                  <span className="mt-1 text-xs leading-relaxed text-muted">{t(lang, meta.help)}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-6 grid gap-3 sm:grid-cols-2">
          <a
            href={profile.whatsapp}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-3 rounded-card bg-emerald px-4 py-4 text-surface shadow-card"
          >
            <span className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-full bg-emerald-deep">
                <MessageCircle className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold">{t(lang, "askWhatsapp")}</span>
                <span className="block text-xs text-mint">{t(lang, "chatHelp")}</span>
              </span>
            </span>
            <ChevronRight className="size-5" aria-hidden />
          </a>
          <label className="flex h-full min-h-16 items-center gap-2 rounded-card border border-line bg-surface px-4 shadow-card">
            <Search className="size-4 text-muted" aria-hidden />
            <span className="sr-only">{t(lang, "searchMedicines")}</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(lang, "searchFind")}
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            />
          </label>
        </section>

        <section className="mt-10">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-2xl font-medium text-ink">{t(lang, "checkStock")}</h2>
            <p className="text-xs font-medium text-emerald">{t(lang, "realtime")}</p>
          </div>
          <div className="mt-4 grid gap-3">
            <StockRow status="in" lang={lang} />
            <StockRow status="low" lang={lang} />
            <StockRow status="out" lang={lang} />
          </div>
        </section>

        <section id="medicines" className="mt-10">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-3xl font-medium text-ink">{t(lang, "popularMedicines")}</h2>
              <p className="mt-2 text-sm text-muted">
                {stamp ? `${t(lang, "stockUpdated")} ${stamp}. ` : `${t(lang, "stockNever")} `}
                {t(lang, "availabilityNote")}
              </p>
            </div>
            {category !== "All" ? (
              <button type="button" onClick={() => setCategory("All")} className="text-sm font-semibold text-emerald">
                {t(lang, "viewAll")}
              </button>
            ) : null}
          </div>

          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            <Chip active={category === "All"} onClick={() => setCategory("All")}>
              {t(lang, "all")}
            </Chip>
            {CATEGORIES.map((item) => (
              <Chip key={item} active={category === item} onClick={() => setCategory(item)}>
                {item}
              </Chip>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="mt-4 rounded-panel border border-line bg-surface px-5 py-10 text-center text-sm text-muted shadow-card">{t(lang, "noMatch")}</p>
          ) : (
            <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
              {visible.map((medicine) => (
                <li key={medicine.id} className="flex flex-col rounded-card border border-line bg-surface p-4 shadow-card">
                  <div className="flex items-start justify-between gap-2">
                    <StatusBadge status={medicine.status} lang={lang} />
                    {medicine.prescription ? <span className="text-xs font-semibold text-emerald">Rx</span> : null}
                  </div>
                  <p className="mt-3 font-semibold text-ink">{medicine.brand}</p>
                  <p className="text-sm text-muted">{medicine.generic}</p>
                  <p className="mt-2 text-xs text-muted">
                    {medicine.manufacturer} · {medicine.category}
                  </p>
                  <p className="mt-auto pt-3 text-sm font-semibold text-ink">
                    {t(lang, "mrp")} ₹{medicine.mrp}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="contact" className="mt-12 grid gap-6 md:grid-cols-[1.1fr_0.9fr] md:items-start">
          <div className="rounded-panel border border-line bg-surface p-5 shadow-card">
            <h2 className="text-3xl font-medium text-ink">{t(lang, "contact")}</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-muted">{t(lang, "phone")}</dt>
                <dd className="mt-1 font-medium text-ink">
                  <a href={`tel:${profile.phoneTel}`}>{profile.phoneDisplay}</a>
                </dd>
              </div>
              <div>
                <dt className="text-muted">{t(lang, "address")}</dt>
                <dd className="mt-1 font-medium text-ink">{profile.address}</dd>
              </div>
              <div>
                <dt className="text-muted">{t(lang, "hours")}</dt>
                <dd className="mt-1 font-medium text-ink">{profile.hours}</dd>
              </div>
            </dl>
            <p className="mt-5 flex items-start gap-2 text-sm text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald" aria-hidden />
              {t(lang, "noAdvice")}
            </p>
          </div>
          <ShopQr />
        </section>

        <p className="mt-10 text-center text-sm font-medium text-emerald">{t(lang, "trustedFooter")}</p>
      </main>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={"h-11 shrink-0 rounded-full px-4 text-sm font-medium " + (active ? "bg-emerald text-surface" : "border border-line bg-surface text-ink")}
    >
      {children}
    </button>
  );
}

function StatusBadge({ status, lang }: { status: StockStatus; lang: "en" | "hi" }) {
  const tone = status === "in" ? "bg-mint text-emerald-deep" : status === "low" ? "bg-amber-soft text-amber" : "bg-danger-soft text-danger";
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{statusText(lang, status)}</span>;
}

function StockRow({ status, lang }: { status: StockStatus; lang: "en" | "hi" }) {
  const help = status === "in" ? t(lang, "inStockHelp") : status === "low" ? t(lang, "lowStockHelp") : t(lang, "outStockHelp");
  const tone = status === "in" ? "bg-mint text-emerald-deep" : status === "low" ? "bg-amber-soft text-amber" : "bg-danger-soft text-danger";
  return (
    <div className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3 shadow-card">
      <div>
        <p className="font-semibold text-ink">{statusText(lang, status)}</p>
        <p className="text-sm text-muted">{help}</p>
      </div>
      <span className={"rounded-full px-3 py-1 text-xs font-semibold uppercase " + tone}>{statusText(lang, status)}</span>
    </div>
  );
}
