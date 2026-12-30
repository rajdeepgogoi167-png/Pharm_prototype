import { BrandMark } from "@/components/brand-mark";
import { t, useLang } from "@/lib/i18n";
import { usePharmacy } from "@/lib/pharmacy-store";

export function PageLoader({ stock = false }: { stock?: boolean }) {
  const lang = useLang((s) => s.lang);
  const shop = usePharmacy((s) => s.shop);
  const [first, ...rest] = shop.name.split(" ");
  const second = rest.join(" ") || "Pharmacy";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
      <BrandMark size="lg" tone="plain" />
      <p className="mt-6 font-display text-4xl leading-none tracking-wide text-emerald-deep uppercase">{first}</p>
      <p className="mt-2 flex items-center gap-3 text-xs font-semibold tracking-widest text-emerald uppercase">
        <span className="h-px w-8 bg-emerald" aria-hidden />
        {second}
        <span className="h-px w-8 bg-emerald" aria-hidden />
      </p>
      <div className="loader-ring mt-12" aria-hidden />
      <p className="mt-5 text-sm text-muted" aria-live="polite">
        {stock ? t(lang, "loadingStock") : t(lang, "loadingShop")}
      </p>
    </main>
  );
}
