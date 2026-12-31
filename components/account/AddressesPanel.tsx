"use client";

import { useState, type FormEvent } from "react";
import { AddressIcon } from "@/components/header/icons";
import { accountApi, type Shopper, type ShopperAddress } from "@/lib/account";
import { useAccount } from "./AccountProvider";
import { cardClass, inputClass, labelClass, primaryButton, secondaryButton } from "./ui";

const MAX = 5;
const blank = (name: string, phone: string): Omit<ShopperAddress, "id"> => ({ label: "Home", name, phone, address: "", pincode: "" });

export function AddressesPanel() {
  const { companyCode, shopper, setShopper } = useAccount();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Omit<ShopperAddress, "id">>(blank("", ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!shopper) return null;
  const list = shopper.addresses;

  async function persist(next: ShopperAddress[]) {
    setBusy(true);
    setError(null);
    try {
      setShopper(await accountApi<Shopper>(companyCode, "addresses", { method: "PUT", body: { addresses: next } }));
      setEditing(null);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function startNew() {
    setDraft(blank(shopper?.name ?? "", shopper?.phone ?? ""));
    setError(null);
    setEditing("new");
  }

  function startEdit(a: ShopperAddress) {
    const { id: _id, ...rest } = a;
    void _id;
    setDraft(rest);
    setError(null);
    setEditing(a.id);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const entry = { ...draft, id: editing && editing !== "new" ? editing : "new" } as ShopperAddress;
    await persist(editing === "new" ? [...list, entry] : list.map((a) => (a.id === editing ? entry : a)));
  }

  const set = (key: keyof Omit<ShopperAddress, "id">) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  return (
    <div className="space-y-6">
      {list.length === 0 && editing === null ? (
        <div className={`${cardClass} py-14 text-center`}>
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sf-bg text-sf-ink">
            <AddressIcon size={26} />
          </span>
          <p className="mt-4 text-base font-semibold text-sf-ink">No saved addresses</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-sf-ink-soft">Save an address once and it is ready the next time you check out.</p>
        </div>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2">
        {list.map((a) => (
          <li className={cardClass} key={a.id}>
            <p className="text-xs font-semibold uppercase tracking-wider text-sf-ink-soft">{a.label}</p>
            <p className="mt-2 text-sm font-semibold text-sf-ink">{a.name}</p>
            <p className="mt-1 text-sm leading-relaxed text-sf-ink-soft">
              {a.address}
              <br />
              {a.pincode}
            </p>
            <p className="mt-1 text-sm text-sf-ink-soft">+91 {a.phone}</p>
            <div className="mt-4 flex gap-4 text-sm">
              <button className="cursor-pointer font-medium text-sf-ink underline underline-offset-2" onClick={() => startEdit(a)} type="button">
                Edit
              </button>
              <button
                className="cursor-pointer font-medium text-red-700 underline underline-offset-2 disabled:opacity-50"
                disabled={busy}
                onClick={() => void persist(list.filter((x) => x.id !== a.id))}
                type="button"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      {editing !== null ? (
        <form className={cardClass} onSubmit={save}>
          <h2 className="text-base font-semibold text-sf-ink">{editing === "new" ? "Add a new address" : "Edit address"}</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="ad-label">
                Save as
              </label>
              <input className={inputClass} id="ad-label" list="ad-labels" maxLength={30} onChange={set("label")} placeholder="Home, Work…" value={draft.label} />
              <datalist id="ad-labels">
                <option value="Home" />
                <option value="Work" />
                <option value="Other" />
              </datalist>
            </div>
            <div>
              <label className={labelClass} htmlFor="ad-name">
                Full name
              </label>
              <input autoComplete="name" className={inputClass} id="ad-name" maxLength={80} onChange={set("name")} required value={draft.name} />
            </div>
            <div>
              <label className={labelClass} htmlFor="ad-phone">
                Mobile number
              </label>
              <input autoComplete="tel-national" className={inputClass} id="ad-phone" inputMode="numeric" maxLength={14} onChange={set("phone")} required value={draft.phone} />
            </div>
            <div>
              <label className={labelClass} htmlFor="ad-pin">
                Pincode
              </label>
              <input autoComplete="postal-code" className={inputClass} id="ad-pin" inputMode="numeric" maxLength={6} onChange={(e) => setDraft((d) => ({ ...d, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) }))} required value={draft.pincode} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="ad-address">
                Address
              </label>
              <textarea autoComplete="street-address" className={`${inputClass} min-h-24`} id="ad-address" maxLength={300} onChange={set("address")} placeholder="House number, street, area, city" required value={draft.address} />
            </div>
          </div>
          {error ? (
            <p className="mt-4 text-sm text-red-700" role="alert">
              {error}
            </p>
          ) : null}
          <div className="mt-6 flex gap-3">
            <button className={primaryButton} disabled={busy} type="submit">
              {busy ? "Saving…" : "Save address"}
            </button>
            <button className={secondaryButton} disabled={busy} onClick={() => setEditing(null)} type="button">
              Cancel
            </button>
          </div>
        </form>
      ) : list.length < MAX ? (
        <button className={secondaryButton} onClick={startNew} type="button">
          Add a new address
        </button>
      ) : (
        <p className="text-sm text-sf-ink-soft">You have saved the most addresses allowed ({MAX}). Delete one to add another.</p>
      )}
      {editing === null && error ? (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
