import { Link } from "@tanstack/react-router";
import { MapPin, Phone } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { LangToggle } from "@/components/lang-toggle";
import { t, useLang } from "@/lib/i18n";
import { usePharmacy } from "@/lib/pharmacy-store";

export function SiteHeader() {
  const shop = usePharmacy((s) => s.shop);
  const lang = useLang((s) => s.lang);
  const nav = [
    { href: "#about", label: t(lang, "about") },
    { href: "#medicines", label: t(lang, "medicines") },
    { href: "#pharmacist", label: t(lang, "pharmacist") },
    { href: "#contact", label: t(lang, "contact") },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a href="#top" className="flex min-w-0 shrink items-center gap-3">
          <BrandMark size="sm" />
          <span className="min-w-0">
            <span className="block truncate font-display text-lg leading-none font-medium text-ink">
              {shop.name}
            </span>
            <span className="mt-1 hidden truncate text-xs tracking-wide text-muted uppercase sm:block">
              {t(lang, "tagline")}
            </span>
          </span>
        </a>
        <nav className="hidden items-center gap-5 lg:flex" aria-label="Pharmacy">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-ink hover:text-emerald"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href={`tel:${shop.phoneTel}`}
            className="hidden h-11 items-center gap-2 rounded-full bg-emerald px-4 text-sm font-semibold text-surface sm:inline-flex"
          >
            <Phone className="size-4" aria-hidden />
            {t(lang, "call")}
          </a>
          <a
            href={shop.maps}
            target="_blank"
            rel="noreferrer"
            className="hidden h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink sm:inline-flex"
          >
            <MapPin className="size-4 text-emerald" aria-hidden />
            {t(lang, "directions")}
          </a>
          <LangToggle />
          <Link
            to="/login"
            className="inline-flex h-11 shrink-0 items-center rounded-full border border-line bg-surface px-3 text-sm font-semibold text-ink sm:px-4"
          >
            {t(lang, "owner")}
          </Link>
        </div>
      </div>
      <nav
        className="flex gap-2 overflow-x-auto px-4 pb-3 lg:hidden"
        aria-label="Pharmacy sections"
      >
        {nav.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="inline-flex h-10 shrink-0 items-center rounded-full border border-line bg-surface px-3 text-sm font-medium text-ink"
          >
            {item.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
