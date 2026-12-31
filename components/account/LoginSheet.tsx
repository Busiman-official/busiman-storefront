"use client";

/**
 * The sign-in panel: one panel for both signing in and making an account. The store decides how a
 * shopper proves who they are: a mobile number and a text code while the store can send texts, or an
 * email and an emailed code when it cannot. If that changes while the panel is open, it switches by
 * itself and says so.
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { accountApi, AccountError, type CodeRequested, type LoginMode, type Shopper } from "@/lib/account";
import { useAccount } from "./AccountProvider";

type Step = "target" | "code";

function CloseIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="20" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  );
}

export function LoginSheet() {
  const { companyCode, loginRequest, closeLogin, signedIn } = useAccount();
  const open = loginRequest !== null;

  const [mode, setMode] = useState<LoginMode | null>(null);
  const [step, setStep] = useState<Step>("target");
  const [target, setTarget] = useState("");
  const [code, setCode] = useState("");
  const [requested, setRequested] = useState<CodeRequested | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [touched, setTouched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fresh every time the panel opens: ask the store which door to show.
  useEffect(() => {
    if (!open) return;
    setStep("target");
    setTarget("");
    setCode("");
    setRequested(null);
    setError(null);
    setNotice(null);
    setTouched(false);
    setMode(null);
    let live = true;
    accountApi<{ mode: LoginMode }>(companyCode, "options")
      .then((o) => live && setMode(o.mode))
      .catch(() => live && setMode("email"));
    return () => {
      live = false;
    };
  }, [open, companyCode]);

  useEffect(() => {
    if (open && mode) inputRef.current?.focus();
  }, [open, mode, step]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeLogin();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, closeLogin]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const handleModeChange = useCallback((e: unknown): boolean => {
    if (e instanceof AccountError && e.code === "LOGIN_MODE_CHANGED") {
      const next = (e.details?.mode === "mobile" ? "mobile" : "email") as LoginMode;
      setMode(next);
      setStep("target");
      setTarget("");
      setError(null);
      setNotice(e.message);
      return true;
    }
    return false;
  }, []);

  async function ask(e?: FormEvent) {
    e?.preventDefault();
    if (!mode || busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const r = await accountApi<CodeRequested>(companyCode, "code", { method: "POST", body: { mode, target } });
      setRequested(r);
      setStep("code");
      setCode("");
      setWait(r.resendAfterSeconds);
    } catch (err) {
      if (!handleModeChange(err)) setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verify(e?: FormEvent) {
    e?.preventDefault();
    if (!mode || !requested || busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await accountApi<{ shopper: Shopper; isNew: boolean }>(companyCode, "verify", { method: "POST", body: { mode, target, code } });
      signedIn(r.shopper);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;
  const isMobile = mode === "mobile";
  // Only an address or number that looks real can ask for a code, so a typo is caught before it costs a message.
  const looksValid = isMobile ? target.replace(/\D/g, "").length >= 10 : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(target.trim());
  const codeLength = requested?.codeLength ?? (isMobile ? 4 : 6);

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center">
      <button aria-label="Close" className="absolute inset-0 cursor-default bg-black/50" onClick={closeLogin} tabIndex={-1} type="button" />
      <div
        aria-labelledby="sf-login-title"
        aria-modal="true"
        className="relative w-full max-w-md bg-white px-6 pb-8 pt-6 shadow-2xl sm:rounded-sm sm:px-8"
        role="dialog"
      >
        <button aria-label="Close" className="absolute right-4 top-4 cursor-pointer p-1 text-sf-ink-soft hover:text-sf-ink" onClick={closeLogin} type="button">
          <CloseIcon />
        </button>

        <h2 className="text-xl font-semibold tracking-tight text-sf-ink" id="sf-login-title">
          {step === "target" ? "Sign in or create account" : "Enter your code"}
        </h2>
        <p className="mt-1 text-sm text-sf-ink-soft">
          {loginRequest?.reason ?? (step === "target" ? "Save favourites, see your orders and check out faster." : "")}
          {step === "code" && requested ? `We sent a ${requested.codeLength} digit code to ${requested.maskedTarget}.` : ""}
        </p>

        {notice ? (
          <p className="mt-4 rounded-sm border border-sf-line bg-sf-bg px-3 py-2 text-sm text-sf-ink" role="status">
            {notice}
          </p>
        ) : null}

        {mode === null ? (
          <div className="mt-8 h-24 animate-pulse rounded-sm bg-sf-bg" />
        ) : step === "target" ? (
          <form className="mt-6 space-y-4" onSubmit={ask}>
            <label className="block text-sm font-medium text-sf-ink" htmlFor="sf-login-target">
              {isMobile ? "Mobile number" : "Email address"}
            </label>
            <div className="flex items-stretch border border-sf-ink-soft/60 focus-within:border-sf-ink">
              {isMobile ? <span className="flex items-center border-r border-sf-line bg-sf-bg px-3 text-sm text-sf-ink-soft">+91</span> : null}
              <input
                autoComplete={isMobile ? "tel-national" : "email"}
                className="min-w-0 flex-1 bg-white px-3 py-3 text-base text-sf-ink outline-none"
                id="sf-login-target"
                inputMode={isMobile ? "numeric" : "email"}
                maxLength={isMobile ? 14 : 254}
                onBlur={() => setTouched(true)}
                onChange={(e) => setTarget(isMobile ? e.target.value.replace(/[^\d+ -]/g, "") : e.target.value)}
                placeholder={isMobile ? "10 digit mobile number" : "you@example.com"}
                ref={inputRef}
                type={isMobile ? "tel" : "email"}
                value={target}
              />
            </div>
            {error ? (
              <p className="text-sm text-red-700" role="alert">
                {error}
              </p>
            ) : touched && target.trim() && !looksValid ? (
              <p className="text-sm text-red-700" role="alert">
                {isMobile ? "Enter your 10 digit mobile number." : "Enter a valid email address, like you@example.com."}
              </p>
            ) : null}
            <button
              className="w-full cursor-pointer bg-sf-accent py-3.5 text-sm font-semibold uppercase tracking-wide text-sf-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={busy || !looksValid}
              type="submit"
            >
              {busy ? "Sending…" : "Get code"}
            </button>
            <p className="text-xs text-sf-ink-soft">
              {isMobile ? "We will text you a code. Standard message rates may apply." : "We will email you a code. It can take a minute to arrive."}
            </p>
          </form>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={verify}>
            <label className="block text-sm font-medium text-sf-ink" htmlFor="sf-login-code">
              {codeLength} digit code
            </label>
            <input
              autoComplete="one-time-code"
              className="w-full border border-sf-ink-soft/60 bg-white px-3 py-3 text-center text-2xl font-semibold tracking-[0.5em] text-sf-ink outline-none focus:border-sf-ink"
              id="sf-login-code"
              inputMode="numeric"
              maxLength={codeLength}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, codeLength))}
              ref={inputRef}
              value={code}
            />
            {error ? (
              <p className="text-sm text-red-700" role="alert">
                {error}
              </p>
            ) : null}
            <button
              className="w-full cursor-pointer bg-sf-accent py-3.5 text-sm font-semibold uppercase tracking-wide text-sf-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={busy || code.length !== codeLength}
              type="submit"
            >
              {busy ? "Checking…" : "Verify and continue"}
            </button>
            <div className="flex items-center justify-between text-sm">
              <button
                className="cursor-pointer text-sf-ink underline underline-offset-2"
                onClick={() => {
                  setStep("target");
                  setError(null);
                }}
                type="button"
              >
                {isMobile ? "Change number" : "Change email"}
              </button>
              <button
                className="cursor-pointer text-sf-ink underline underline-offset-2 disabled:cursor-not-allowed disabled:text-sf-ink-soft disabled:no-underline"
                disabled={wait > 0 || busy}
                onClick={() => ask()}
                type="button"
              >
                {wait > 0 ? `Send again in ${wait}s` : "Send again"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
