import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { t, useLang } from "@/lib/i18n";
import { usePharmacy } from "@/lib/pharmacy-store";

type Props = {
  size?: number;
  showActions?: boolean;
};

export function ShopQr({ size = 208, showActions = true }: Props) {
  const shop = usePharmacy((s) => s.shop);
  const lang = useLang((s) => s.lang);
  const [src, setSrc] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const page = `${window.location.origin}/`;
    setUrl(page);
    let cancel = false;
    void QRCode.toDataURL(page, {
      margin: 1,
      width: Math.round(size * 3),
      errorCorrectionLevel: "H",
      color: { dark: "#084834", light: "#ffffff" },
    }).then((data) => {
      if (!cancel) setSrc(data);
    });
    return () => {
      cancel = true;
    };
  }, [size]);

  function download() {
    if (!src) return;
    const a = document.createElement("a");
    a.href = src;
    a.download = "sharma-pharmacy-qr.png";
    a.click();
  }

  async function share() {
    const shareUrl = url || window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: shop.name, text: `Scan to check stock at ${shop.name}, ${shop.city}.`, url: shareUrl });
        return;
      } catch {
        /* user cancelled or share failed — fall through to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard may be blocked in the preview */
    }
  }

  return (
    <div id="shop-qr">
      <article id="counter-card" className="rounded-panel border border-line bg-surface p-5 shadow-card">
        <p className="text-xs font-medium tracking-wide text-emerald uppercase">Counter QR</p>
        <h2 className="mt-1 text-2xl font-medium text-ink">{t(lang, "scanQr")}</h2>
        <p className="mt-2 text-sm text-muted">{t(lang, "qrHelp")}</p>
        <div className="mx-auto mt-5 grid w-fit place-items-center rounded-xl border border-line bg-paper p-3">
          {src ? (
            <img src={src} width={size} height={size} alt={`QR code that opens the ${shop.name} website`} className="size-52" />
          ) : (
            <div className="skeleton size-52 rounded-xl" aria-live="polite" aria-label={t(lang, "loading")} />
          )}
        </div>
        <p className="mt-4 text-center text-sm text-muted">
          {shop.name} · {shop.city}
        </p>
        {url ? <p className="sr-only">{url}</p> : null}
      </article>
      {showActions ? (
        <div className="print:hidden">
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={download} disabled={!src} className="h-12 rounded-full bg-emerald text-sm font-semibold text-surface disabled:opacity-50">
              {t(lang, "saveQr")}
            </button>
            <button type="button" onClick={() => void share()} className="h-12 rounded-full border border-line bg-surface text-sm font-semibold text-ink">
              {copied ? t(lang, "copied") : t(lang, "shareLink")}
            </button>
          </div>
          <button type="button" onClick={() => window.print()} className="mt-2 h-11 w-full text-sm font-medium text-muted">
            {t(lang, "printCard")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
