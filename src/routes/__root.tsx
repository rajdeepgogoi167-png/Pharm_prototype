import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { AppLoading } from "@/components/app-loading";
import { PageLoader } from "@/components/page-loader";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { useLang } from "@/lib/i18n";
import { usePharmacy } from "@/lib/pharmacy-store";
import { useEffect } from "react";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Sharma Pharmacy" },
      { name: "description", content: "Sample neighbourhood pharmacy in Lucknow. Call, directions, pharmacist details, and medicine availability." },
      { name: "theme-color", content: "#084834" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,520;9..144,640&family=Noto+Sans+Devanagari:wght@400;500;600&family=Outfit:wght@400;500;600&display=swap",
      },
    ],
  }),
  pendingComponent: PageLoader,
  component: Root,
});

function Root() {
  const loadPublic = usePharmacy((s) => s.loadPublic);
  const hydrateLang = useLang((s) => s.hydrateLang);
  const lang = useLang((s) => s.lang);

  useEffect(() => {
    hydrateLang();
    void loadPublic();
    const timer = window.setInterval(() => {
      void loadPublic();
    }, 4000);
    const onFocus = () => {
      void loadPublic();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [hydrateLang, loadPublic]);

  return (
    <html lang={lang === "hi" ? "hi" : "en"} className="antialiased" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <AppLoading>
            <Outlet />
          </AppLoading>
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  );
}
