import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { BrandMark } from "@/components/brand-mark";
import { LangToggle } from "@/components/lang-toggle";
import { PageLoader } from "@/components/page-loader";
import { authClient, GROK_PROVIDERS, signIn } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { t, useLang } from "@/lib/i18n";
import { claimOwner, getOwnerSetup } from "@/lib/pharmacy-api";
import { usePharmacy } from "@/lib/pharmacy-store";

export const Route = createFileRoute("/login")({
  pendingComponent: PageLoader,
  component: Login,
});

function Login() {
  const lang = useLang((s) => s.lang);
  const shop = usePharmacy((s) => s.shop);
  const { user, isPending } = useCurrentUserState();
  const navigate = useNavigate();
  const [hasOwner, setHasOwner] = useState<boolean | null>(null);
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getOwnerSetup().then((setup) => {
      setHasOwner(setup.hasOwner);
      setMode(setup.hasOwner ? "in" : "up");
    });
  }, []);

  useEffect(() => {
    if (isPending || !user) return;
    void claimOwner()
      .then((result) => {
        if (!result.ok) {
          setError(result.error);
          return;
        }
        void navigate({ to: "/owner" });
      })
      .catch(() => setError("Could not open the owner screens."));
  }, [isPending, user, navigate]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "up") {
        const { error: signUpError } = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim() || shop.name,
        });
        if (signUpError) {
          setError(signUpError.message ?? "Could not create the account.");
          return;
        }
      } else {
        const { error: signInError } = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError(signInError.message ?? "Those details did not match.");
          return;
        }
      }
      const claimed = await claimOwner();
      if (!claimed.ok) {
        setError(claimed.error);
        return;
      }
      void navigate({ to: "/owner" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  const creating = mode === "up" && hasOwner === false;

  if (hasOwner === null) return <PageLoader />;

  return (
    <main className="relative min-h-screen overflow-hidden bg-paper">
      <img src={shop.interior} alt="" className="absolute inset-0 size-full object-cover opacity-20" />
      <div className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex h-11 items-center text-sm font-medium text-emerald">
            {t(lang, "backToShop")}
          </Link>
          <LangToggle />
        </div>
        <div className="mt-6 flex flex-col items-center text-center">
          <BrandMark size="lg" />
          <p className="mt-4 text-xs font-semibold tracking-widest text-emerald uppercase">{shop.name}</p>
          <h1 className="mt-2 text-4xl font-medium text-ink">{creating ? t(lang, "createAccount") : t(lang, "welcomeBack")}</h1>
          <p className="mt-3 max-w-xs text-sm text-muted">{creating ? t(lang, "createHelp") : t(lang, "signInHelp")}</p>
        </div>

        <form onSubmit={(e) => void submit(e)} className="mt-8 space-y-4 rounded-panel border border-line bg-surface p-5 shadow-card">
          {creating ? <Field icon={User} label={t(lang, "name")} value={name} onChange={setName} autoComplete="name" /> : null}
          <Field icon={Mail} label={t(lang, "email")} value={email} onChange={setEmail} type="email" autoComplete="username" />
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">{t(lang, "password")}</span>
            <span className="flex h-12 items-center gap-2 rounded-xl border border-line bg-paper px-3 focus-within:border-emerald">
              <Lock className="size-4 text-muted" aria-hidden />
              <input
                value={password}
                type={showPassword ? "text" : "password"}
                autoComplete={creating ? "new-password" : "current-password"}
                onChange={(e) => setPassword(e.target.value)}
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none"
              />
              <button type="button" onClick={() => setShowPassword((open) => !open)} className="grid size-10 place-items-center text-muted" aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              </button>
            </span>
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <button type="submit" disabled={busy || hasOwner === null} className="h-12 w-full rounded-full bg-emerald text-sm font-semibold text-surface disabled:opacity-60">
            {creating ? t(lang, "create") : t(lang, "logIn")}
          </button>
        </form>

        <div className="mt-4 space-y-2">
          {GROK_PROVIDERS.map((provider) => (
            <button
              key={provider.providerId}
              type="button"
              onClick={() => void signIn(provider.providerId, { callbackURL: "/owner" })}
              className="h-12 w-full rounded-full border border-line bg-surface text-sm font-semibold text-ink"
            >
              Continue with {provider.label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-card border border-line bg-surface/90 px-4 py-3">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-emerald" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-ink">{t(lang, "secureLogin")}</p>
            <p className="mt-1 text-xs text-muted">{t(lang, "secureHelp")}</p>
          </div>
        </div>
      </div>
    </main>
  );
}

function Field({
  icon: Icon,
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      <span className="flex h-12 items-center gap-2 rounded-xl border border-line bg-paper px-3 focus-within:border-emerald">
        <Icon className="size-4 text-muted" aria-hidden />
        <input
          value={value}
          type={type}
          autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
          className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none"
        />
      </span>
    </label>
  );
}
