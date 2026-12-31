"use client";

/**
 * Wraps every account page: shows a calm placeholder while we find out who is signed in, asks a
 * signed-out visitor to sign in (the panel opens by itself once, and a button reopens it), and shows
 * the page only to a signed-in shopper.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { useAccount } from "./AccountProvider";

export function AccountGate({ children, reason }: { children: ReactNode; reason: string }) {
  const { status, openLogin } = useAccount();
  const asked = useRef(false);

  useEffect(() => {
    if (status === "guest" && !asked.current) {
      asked.current = true;
      openLogin({ reason });
    }
  }, [status, openLogin, reason]);

  if (status === "loading") {
    return (
      <div aria-busy="true" className="space-y-4">
        <div className="h-8 w-1/3 animate-pulse bg-sf-bg" />
        <div className="h-40 animate-pulse bg-sf-bg" />
      </div>
    );
  }

  if (status === "guest") {
    return (
      <div className="border border-sf-line px-6 py-14 text-center">
        <p className="text-lg font-semibold text-sf-ink">Sign in to continue</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-sf-ink-soft">{reason}</p>
        <button
          className="mt-6 cursor-pointer bg-sf-accent px-8 py-3 text-xs font-semibold uppercase tracking-wider text-sf-on-accent hover:opacity-90"
          onClick={() => openLogin({ reason })}
          type="button"
        >
          Login / Signup
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
