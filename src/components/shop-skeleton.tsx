import { t, useLang } from "@/lib/i18n";

function Bone({ className }: { className: string }) {
  return <div className={"skeleton " + className} />;
}

export function ShopSkeleton() {
  const lang = useLang((s) => s.lang);

  return (
    <div className="min-h-screen bg-paper" aria-busy="true" aria-live="polite">
      <p className="sr-only">{t(lang, "loadingShop")}</p>
      <div className="bg-emerald-deep px-4 py-2">
        <div className="mx-auto h-3 max-w-xs rounded-full bg-mint/40" />
      </div>
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Bone className="size-10 rounded-2xl" />
            <div>
              <Bone className="h-4 w-36 rounded-full" />
              <Bone className="mt-2 hidden h-3 w-28 rounded-full sm:block" />
            </div>
          </div>
          <div className="flex gap-2">
            <Bone className="hidden h-11 w-20 rounded-full sm:block" />
            <Bone className="h-11 w-16 rounded-full" />
            <Bone className="h-11 w-20 rounded-full" />
          </div>
        </div>
        <div className="flex gap-2 overflow-hidden px-4 pb-3 lg:hidden">
          <Bone className="h-10 w-20 shrink-0 rounded-full" />
          <Bone className="h-10 w-24 shrink-0 rounded-full" />
          <Bone className="h-10 w-28 shrink-0 rounded-full" />
          <Bone className="h-10 w-20 shrink-0 rounded-full" />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <section className="grid items-center gap-6 py-6 md:grid-cols-2 md:gap-10 md:py-10">
          <div>
            <Bone className="h-4 w-52 rounded-full" />
            <Bone className="mt-4 h-10 w-full rounded-xl" />
            <Bone className="mt-3 h-10 w-4/5 rounded-xl" />
            <Bone className="mt-4 h-4 w-full rounded-full" />
            <Bone className="mt-2 h-4 w-3/4 rounded-full" />
            <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-md">
              <Bone className="h-14 rounded-2xl" />
              <Bone className="h-14 rounded-2xl" />
            </div>
          </div>
          <Bone className="aspect-4/3 w-full rounded-panel" />
        </section>
        <section className="overflow-hidden rounded-panel bg-surface shadow-card">
          <div className="grid md:grid-cols-[0.9fr_1.1fr]">
            <Bone className="h-64 w-full rounded-none" />
            <div className="p-5 sm:p-7">
              <Bone className="h-3 w-36 rounded-full" />
              <Bone className="mt-3 h-8 w-48 rounded-xl" />
              <Bone className="mt-3 h-4 w-full rounded-full" />
              <Bone className="mt-5 h-16 w-full rounded-card" />
            </div>
          </div>
        </section>
        <section className="mt-10">
          <Bone className="mx-auto h-4 w-40 rounded-full" />
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="min-h-28 rounded-card border border-line bg-surface p-4 shadow-card">
                <Bone className="size-10 rounded-xl" />
                <Bone className="mt-3 h-4 w-20 rounded-full" />
                <Bone className="mt-2 h-3 w-full rounded-full" />
              </div>
            ))}
          </div>
        </section>
        <section className="mt-6 grid gap-3 sm:grid-cols-2">
          <Bone className="h-16 rounded-card" />
          <Bone className="h-16 rounded-card" />
        </section>
        <section className="mt-10">
          <Bone className="h-7 w-48 rounded-xl" />
          <div className="mt-4 flex gap-2 overflow-hidden">
            <Bone className="h-10 w-16 shrink-0 rounded-full" />
            <Bone className="h-10 w-24 shrink-0 rounded-full" />
            <Bone className="h-10 w-28 shrink-0 rounded-full" />
            <Bone className="h-10 w-16 shrink-0 rounded-full" />
            <Bone className="h-10 w-24 shrink-0 rounded-full" />
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="rounded-card border border-line bg-surface p-4 shadow-card">
                <Bone className="h-6 w-20 rounded-full" />
                <Bone className="mt-3 h-4 w-4/5 rounded-full" />
                <Bone className="mt-2 h-3 w-3/5 rounded-full" />
                <Bone className="mt-4 h-4 w-16 rounded-full" />
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

export function OwnerLoading() {
  return <OwnerSkeleton />;
}

export function OwnerSkeleton() {
  const lang = useLang((s) => s.lang);

  return (
    <div className="mx-auto min-h-screen max-w-lg bg-paper" aria-busy="true" aria-live="polite">
      <p className="sr-only">{t(lang, "loadingStock")}</p>
      <div className="bg-emerald-deep px-4 py-5">
        <div className="flex items-center gap-3">
          <Bone className="size-10 rounded-2xl" />
          <div className="flex-1">
            <Bone className="h-5 w-40 rounded-full" />
            <Bone className="mt-2 h-3 w-28 rounded-full" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 py-5">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="rounded-panel border border-line bg-surface p-4 shadow-card">
            <Bone className="h-8 w-10 rounded-full" />
            <Bone className="mt-3 h-3 w-20 rounded-full" />
          </div>
        ))}
      </div>
      <div className="space-y-3 px-4">
        <Bone className="h-12 w-full rounded-card" />
        <div className="rounded-panel border border-line bg-surface p-4 shadow-card">
          <Bone className="h-4 w-28 rounded-full" />
          <Bone className="mt-4 h-3 w-full rounded-full" />
          <Bone className="mt-3 h-3 w-4/5 rounded-full" />
          <Bone className="mt-3 h-3 w-3/5 rounded-full" />
        </div>
      </div>
    </div>
  );
}
