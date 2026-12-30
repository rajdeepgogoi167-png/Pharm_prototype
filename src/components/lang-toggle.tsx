import { t, useLang } from "@/lib/i18n";

export function LangToggle() {
  const lang = useLang((s) => s.lang);
  const setLang = useLang((s) => s.setLang);
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "en" ? "hi" : "en")}
      className="inline-flex h-11 items-center rounded-full border border-line bg-surface px-3 text-sm font-semibold text-ink"
    >
      {t(lang, "language")}
    </button>
  );
}
