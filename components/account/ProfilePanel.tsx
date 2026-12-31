"use client";

import { useState, type FormEvent } from "react";
import { accountApi, type CodeRequested, type Shopper } from "@/lib/account";
import { useAccount } from "./AccountProvider";
import { cardClass, inputClass, labelClass, primaryButton, secondaryButton } from "./ui";

function message(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong. Please try again.";
}

export function ProfilePanel() {
  const { companyCode, shopper, setShopper, logout } = useAccount();
  const [name, setName] = useState(shopper?.name ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [emailStep, setEmailStep] = useState<"form" | "code">("form");
  const [requested, setRequested] = useState<CodeRequested | null>(null);
  const [code, setCode] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  const [allBusy, setAllBusy] = useState(false);

  if (!shopper) return null;

  async function saveName(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNameError(null);
    setSaved(false);
    try {
      setShopper(await accountApi<Shopper>(companyCode, "me", { method: "PATCH", body: { name } }));
      setSaved(true);
    } catch (err) {
      setNameError(message(err));
    } finally {
      setSaving(false);
    }
  }

  async function sendEmailCode(e?: FormEvent) {
    e?.preventDefault();
    setEmailBusy(true);
    setEmailError(null);
    try {
      setRequested(await accountApi<CodeRequested>(companyCode, "email/code", { method: "POST", body: { target: email } }));
      setEmailStep("code");
      setCode("");
    } catch (err) {
      setEmailError(message(err));
    } finally {
      setEmailBusy(false);
    }
  }

  async function verifyEmail(e: FormEvent) {
    e.preventDefault();
    setEmailBusy(true);
    setEmailError(null);
    try {
      setShopper(await accountApi<Shopper>(companyCode, "email/verify", { method: "POST", body: { target: email, code } }));
      setEmailStep("form");
      setEmail("");
    } catch (err) {
      setEmailError(message(err));
    } finally {
      setEmailBusy(false);
    }
  }

  async function logoutAll() {
    setAllBusy(true);
    try {
      await accountApi(companyCode, "logout-all", { method: "POST" });
    } catch {
      /* already signed out elsewhere: the next step signs out here too */
    }
    await logout();
  }

  return (
    <div className="space-y-6">
      <form className={cardClass} onSubmit={saveName}>
        <h2 className="text-base font-semibold text-sf-ink">Your details</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass} htmlFor="acc-name">
              Full name
            </label>
            <input
              autoComplete="name"
              className={inputClass}
              id="acc-name"
              maxLength={80}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
              placeholder="Your name"
              value={name}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="acc-phone">
              Mobile number
            </label>
            <input className={inputClass} id="acc-phone" readOnly value={shopper.phone ? `+91 ${shopper.phone}` : "Not added"} />
          </div>
          <div>
            <label className={labelClass} htmlFor="acc-email">
              Email
            </label>
            <input className={inputClass} id="acc-email" readOnly value={shopper.email ?? "Not added"} />
          </div>
        </div>
        {nameError ? (
          <p className="mt-4 text-sm text-red-700" role="alert">
            {nameError}
          </p>
        ) : null}
        <div className="mt-6 flex items-center gap-4">
          <button className={primaryButton} disabled={saving || name.trim().length === 0 || name.trim() === (shopper.name ?? "")} type="submit">
            {saving ? "Saving…" : "Save changes"}
          </button>
          {saved ? <span className="text-sm text-green-800">Saved</span> : null}
        </div>
      </form>

      {!shopper.email ? (
        <div className={cardClass}>
          <h2 className="text-base font-semibold text-sf-ink">Add your email</h2>
          <p className="mt-1 text-sm text-sf-ink-soft">With an email on your account you can always sign in, even when the store cannot send text messages.</p>
          {emailStep === "form" ? (
            <form className="mt-5 flex flex-col gap-3 sm:flex-row" onSubmit={sendEmailCode}>
              <input aria-label="Email" autoComplete="email" className={inputClass} inputMode="email" onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" type="email" value={email} />
              <button className={`${secondaryButton} shrink-0`} disabled={emailBusy || email.trim().length < 5} type="submit">
                {emailBusy ? "Sending…" : "Send code"}
              </button>
            </form>
          ) : (
            <form className="mt-5 space-y-3" onSubmit={verifyEmail}>
              <p className="text-sm text-sf-ink">We sent a {requested?.codeLength ?? 6} digit code to {requested?.maskedTarget}.</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  aria-label="Email code"
                  autoComplete="one-time-code"
                  className={inputClass}
                  inputMode="numeric"
                  maxLength={6}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="6 digit code"
                  value={code}
                />
                <button className={`${primaryButton} shrink-0`} disabled={emailBusy || code.length !== (requested?.codeLength ?? 6)} type="submit">
                  {emailBusy ? "Checking…" : "Verify"}
                </button>
              </div>
              <button className="cursor-pointer text-sm text-sf-ink underline underline-offset-2" onClick={() => setEmailStep("form")} type="button">
                Use a different email
              </button>
            </form>
          )}
          {emailError ? (
            <p className="mt-3 text-sm text-red-700" role="alert">
              {emailError}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className={cardClass}>
        <h2 className="text-base font-semibold text-sf-ink">Sign out</h2>
        <p className="mt-1 text-sm text-sf-ink-soft">Lost a phone or used a shared computer? Sign out of every device at once.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className={secondaryButton} onClick={() => void logout()} type="button">
            Log out
          </button>
          <button className={secondaryButton} disabled={allBusy} onClick={logoutAll} type="button">
            {allBusy ? "Signing out…" : "Log out of all devices"}
          </button>
        </div>
      </div>
    </div>
  );
}
