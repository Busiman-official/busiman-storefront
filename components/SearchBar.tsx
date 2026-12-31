"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { MicIcon, SearchIcon } from "./header/icons";

// The browser's own speech recognition (Chrome, Edge, Safari). Not in every browser and not in the
// standard TypeScript types, so the mic simply does not show where it is missing.
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function recognitionCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  // Browsers only allow the microphone on https (or localhost); on plain http it would just fail.
  if (!window.isSecureContext) return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** What to tell the shopper when the browser's speech recognition stops with an error. */
function voiceErrorText(error: string): string | null {
  switch (error) {
    case "aborted":
      return null;
    case "not-allowed":
    case "service-not-allowed":
      return "The microphone is blocked. Allow it in your browser settings to search by voice.";
    case "no-speech":
      return "We did not hear anything. Tap the mic and try again.";
    case "audio-capture":
      return "No microphone was found on this device.";
    case "network":
      return "Voice search needs an internet connection.";
    default:
      return "Voice search did not work. Please type your search.";
  }
}

export function SearchBar({ companyCode, initialQuery = "" }: { companyCode: string; initialQuery?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState(initialQuery);
  const [listening, setListening] = useState(false);
  // Set after the page loads, so the server's HTML and the browser's first render agree.
  const [micOk, setMicOk] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => setMicOk(recognitionCtor() !== null), []);
  // Leaving the page while the mic is open must close it, or the browser keeps listening.
  useEffect(
    () => () => {
      rec.current?.stop();
      if (noteTimer.current) clearTimeout(noteTimer.current);
    },
    [],
  );

  function tell(text: string | null) {
    if (noteTimer.current) clearTimeout(noteTimer.current);
    setNote(text);
    if (text) noteTimer.current = setTimeout(() => setNote(null), 5000);
  }

  // Stay inside the admin editor if that's where this search bar is being used — mirrors
  // AdminNavGuard's own rewrite for plain links, needed here too since this navigates via
  // router.push rather than a clickable <a href>.
  function searchBasePath(): string {
    const adminPrefix = `/s/${companyCode}/admin`;
    return pathname?.startsWith(adminPrefix) ? adminPrefix : `/s/${companyCode}`;
  }

  function go(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    router.push(`${searchBasePath()}/search?q=${encodeURIComponent(trimmed)}`);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    go(q);
  }

  function speak() {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    tell(null);
    const r = new Ctor();
    r.lang = "en-IN";
    r.continuous = false;
    // Show the words in the box while the shopper is still speaking, and search once they stop.
    r.interimResults = true;
    r.maxAlternatives = 1;
    let finalText = "";
    r.onresult = (e) => {
      let heard = "";
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const part = e.results[i]?.[0]?.transcript ?? "";
        if (e.results[i]?.isFinal) finalText += part;
        else heard += part;
      }
      const shown = (finalText + heard).trim();
      if (shown) setQ(shown);
    };
    r.onerror = (e) => {
      setListening(false);
      tell(voiceErrorText(e.error));
    };
    r.onend = () => {
      setListening(false);
      const said = finalText.trim();
      if (said) go(said);
    };
    rec.current = r;
    setListening(true);
    try {
      r.start();
    } catch {
      setListening(false);
      tell("Voice search did not work. Please type your search.");
    }
  }

  return (
    <form className="flex w-full items-center gap-2" onSubmit={handleSubmit} role="search">
      <div className="relative min-w-0 flex-1">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sf-ink">
          <SearchIcon size={18} />
        </span>
        <input
          aria-label="Search products"
          className={`w-full rounded-md border border-sf-line bg-sf-bg py-2.5 pl-10 text-sm text-sf-ink placeholder:text-sf-ink-soft focus:border-sf-ink focus:bg-white ${micOk ? "pr-11" : "pr-3"}`}
          name="q"
          onChange={(e) => setQ(e.target.value)}
          placeholder={listening ? "Listening…" : "Search"}
          type="search"
          value={q}
        />
        {micOk ? (
          <button
            aria-label={listening ? "Stop voice search" : "Search by voice"}
            aria-pressed={listening}
            className={`absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1.5 ${listening ? "text-red-600" : "text-sf-ink"}`}
            onClick={speak}
            type="button"
          >
            <MicIcon size={18} />
          </button>
        ) : null}
        {note ? (
          <p className="absolute left-0 top-full z-20 mt-1 max-w-full bg-sf-accent-deep px-3 py-2 text-xs text-white shadow-lg" role="status">
            {note}
          </p>
        ) : null}
      </div>
    </form>
  );
}
