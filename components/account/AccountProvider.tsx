"use client";

/**
 * Who is signed in on this store, shared by the header, the product cards (the heart) and the
 * account pages. The sign-in token itself is an httpOnly cookie this code never sees; it only asks
 * "who am I" and shows the answer.
 *
 * Favourites need an account: tapping a heart while signed out opens the sign-in panel, and once the
 * shopper is in, the product they tapped is saved without asking again.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { accountApi, AccountError, type Shopper } from "@/lib/account";

type Status = "loading" | "guest" | "in";

export interface LoginRequest {
  /** What the shopper was trying to do, shown as one line in the panel ("Sign in to save favourites"). */
  reason?: string;
  /** Where to go once they are signed in (a page that needs an account). */
  then?: string;
  /** A product to put in favourites once they are signed in. */
  wishSlug?: string;
}

interface AccountContextValue {
  companyCode: string;
  status: Status;
  shopper: Shopper | null;
  wishlist: ReadonlySet<string>;
  loginRequest: LoginRequest | null;
  openLogin: (request?: LoginRequest) => void;
  closeLogin: () => void;
  /** Called by the panel once a code was accepted. */
  signedIn: (shopper: Shopper) => void;
  setShopper: (shopper: Shopper) => void;
  toggleWish: (slug: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ companyCode, children }: { companyCode: string; children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [shopper, setShopperState] = useState<Shopper | null>(null);
  const [loginRequest, setLoginRequest] = useState<LoginRequest | null>(null);
  const pending = useRef<LoginRequest | null>(null);

  useEffect(() => {
    let live = true;
    accountApi<Shopper>(companyCode, "me")
      .then((s) => {
        if (!live) return;
        setShopperState(s);
        setStatus("in");
      })
      .catch(() => {
        if (live) setStatus("guest");
      });
    return () => {
      live = false;
    };
  }, [companyCode]);

  const openLogin = useCallback((request?: LoginRequest) => {
    pending.current = request ?? null;
    setLoginRequest(request ?? {});
  }, []);

  const closeLogin = useCallback(() => {
    pending.current = null;
    setLoginRequest(null);
  }, []);

  const setShopper = useCallback((s: Shopper) => setShopperState(s), []);

  const signedIn = useCallback(
    (s: Shopper) => {
      setShopperState(s);
      setStatus("in");
      const next = pending.current;
      pending.current = null;
      setLoginRequest(null);
      if (next?.wishSlug) {
        const slug = next.wishSlug;
        accountApi<{ wishlist: string[] }>(companyCode, `wishlist/${encodeURIComponent(slug)}`, { method: "PUT" })
          .then((r) => setShopperState((cur) => (cur ? { ...cur, wishlist: r.wishlist } : cur)))
          .catch(() => undefined);
      }
      if (next?.then) window.location.assign(next.then);
    },
    [companyCode],
  );

  const toggleWish = useCallback(
    async (slug: string) => {
      if (status !== "in" || !shopper) {
        openLogin({ reason: "Sign in to save your favourites", wishSlug: slug });
        return;
      }
      const has = shopper.wishlist.includes(slug);
      // Show the change at once; put it back if the store says no.
      setShopperState((cur) => (cur ? { ...cur, wishlist: has ? cur.wishlist.filter((s) => s !== slug) : [...cur.wishlist, slug] } : cur));
      try {
        const r = await accountApi<{ wishlist: string[] }>(companyCode, `wishlist/${encodeURIComponent(slug)}`, { method: has ? "DELETE" : "PUT" });
        setShopperState((cur) => (cur ? { ...cur, wishlist: r.wishlist } : cur));
      } catch (e) {
        setShopperState((cur) => (cur ? { ...cur, wishlist: has ? [...cur.wishlist, slug] : cur.wishlist.filter((s) => s !== slug) } : cur));
        if (e instanceof AccountError && e.status === 401) {
          setShopperState(null);
          setStatus("guest");
          openLogin({ reason: "Please sign in again", wishSlug: slug });
        }
      }
    },
    [status, shopper, companyCode, openLogin],
  );

  const logout = useCallback(async () => {
    await accountApi(companyCode, "logout", { method: "POST" }).catch(() => undefined);
    setShopperState(null);
    setStatus("guest");
  }, [companyCode]);

  const wishlist = useMemo(() => new Set(shopper?.wishlist ?? []), [shopper]);

  const value = useMemo<AccountContextValue>(
    () => ({ companyCode, status, shopper, wishlist, loginRequest, openLogin, closeLogin, signedIn, setShopper, toggleWish, logout }),
    [companyCode, status, shopper, wishlist, loginRequest, openLogin, closeLogin, signedIn, setShopper, toggleWish, logout],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used within an AccountProvider");
  return ctx;
}
