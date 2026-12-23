"use client";

import { useEffect, useRef, useState } from "react";

// Praat met Greun. De browser zet spraak om in tekst
// (Chrome en Safari), /api/assistent vraagt het Claude, en het antwoord wordt
// voorgelezen met een Nederlandse stem van het apparaat. Typen kan altijd.
type Beurt = { rol: "nick" | "grønn"; tekst: string };
type Stand = "rust" | "luistert" | "denkt" | "praat";

type Herkenning = {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  onerror: () => void;
  start: () => void;
  stop: () => void;
};

const zetStand = (s: Stand) => document.documentElement.setAttribute("data-assistent", s);

// Het gesprek blijft bewaard in deze browser, zodat herladen het niet wist.
// Eén tik stelt een vraag die vaak terugkomt.
const SNEL = ["Wat moet ik vandaag doen?", "Wat staat er open aan offertes?", "Wat is het dringendst?"];

// Op een klantkaart krijgt Greun die klant mee (alleen het id; de server zoekt
// de gegevens zelf op en controleert de inlog), met eigen snelle vragen.
export function Assistent({ klantId, snel = SNEL }: { klantId?: string; snel?: string[] } = {}) {
  const KEY = klantId ? `gronn-assistent-${klantId}` : "gronn-assistent";
  const [beurten, setBeurten] = useState<Beurt[]>([]);
  const [tekst, setTekst] = useState("");
  const [stand, setStandState] = useState<Stand>("rust");
  const herkenning = useRef<Herkenning | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setBeurten(JSON.parse(localStorage.getItem(KEY) || "[]"));
      } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, [KEY]);
  useEffect(() => {
    try {
      if (beurten.length) localStorage.setItem(KEY, JSON.stringify(beurten.slice(-20)));
      else localStorage.removeItem(KEY);
    } catch {}
  }, [beurten, KEY]);

  const stel = (s: Stand) => {
    setStandState(s);
    zetStand(s);
  };

  // De natuurlijkste Nederlandse stem die het apparaat heeft: neurale stemmen
  // (Edge "Online (Natural)", Google, Apple Premium/Enhanced) eerst, de oude
  // robotstemmen als laatste. Zonder markdown en in korte zinnen, wat rustiger.
  const kiesStem = () => {
    const nl = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("nl"))
    const punt = (v: SpeechSynthesisVoice) =>
      (/natural|online|neural/i.test(v.name) ? 8 : 0) + (/premium|enhanced|verbeterd/i.test(v.name) ? 6 : 0) + (/google/i.test(v.name) ? 4 : 0) + (v.lang === "nl-NL" ? 2 : 0) + (v.localService ? 0 : 1)
    return nl.sort((a, b) => punt(b) - punt(a))[0]
  };

  const spreek = (zin: string) => {
    if (!("speechSynthesis" in window)) return stel("rust");
    const schoon = zin
      .replace(/Grønn/g, "Greun")
      .replace(/[#*_`|>]/g, "")
      .replace(/\bexcl\./g, "exclusief")
      .replace(/\bincl\./g, "inclusief");
    speechSynthesis.cancel();
    const stem = kiesStem();
    const zinnen = schoon.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
    if (!zinnen.length) return stel("rust");
    zinnen.forEach((z, i) => {
      const u = new SpeechSynthesisUtterance(z);
      u.lang = "nl-NL";
      if (stem) u.voice = stem;
      u.rate = 1.05;
      if (i === zinnen.length - 1) u.onend = () => stel("rust");
      speechSynthesis.speak(u);
    });
    stel("praat");
  };

  // Stemmen laden in Chrome pas na een tel; zo staan ze klaar bij het eerste antwoord.
  useEffect(() => {
    if ("speechSynthesis" in window) speechSynthesis.getVoices();
  }, []);

  const vraag = async (v: string) => {
    if (!v.trim()) return;
    const eerder = beurten;
    setBeurten([...eerder, { rol: "nick", tekst: v }]);
    setTekst("");
    stel("denkt");
    try {
      const r = await fetch("/api/assistent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vraag: v, eerder, klantId }),
      });
      const { antwoord } = (await r.json()) as { antwoord: string };
      setBeurten((b) => [...b, { rol: "grønn", tekst: antwoord }]);
      spreek(antwoord);
    } catch {
      setBeurten((b) => [...b, { rol: "grønn", tekst: "Ik kan de server niet bereiken." }]);
      stel("rust");
    }
  };

  const luister = () => {
    if (stand === "luistert") return herkenning.current?.stop();
    const W = window as unknown as { SpeechRecognition?: new () => Herkenning; webkitSpeechRecognition?: new () => Herkenning };
    const Klasse = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Klasse) {
      setBeurten((b) => [...b, { rol: "grønn", tekst: "Spraak werkt in deze browser niet; typ je vraag maar." }]);
      return;
    }
    speechSynthesis?.cancel();
    const h = new Klasse();
    h.lang = "nl-NL";
    h.interimResults = false;
    let gehoord = "";
    h.onresult = (e) => {
      gehoord = Array.from(e.results).map((r) => r[0].transcript).join(" ");
    };
    h.onend = () => (gehoord ? vraag(gehoord) : stel("rust"));
    h.onerror = () => stel("rust");
    herkenning.current = h;
    stel("luistert");
    h.start();
  };

  const label = { rust: "of typ hieronder", luistert: "Ik luister", denkt: "Even denken", praat: "Greun praat" }[stand];

  return (
    <section aria-label="Gesprek met Greun" className="gesprek">
      <div className="spreek">
        <button type="button" onClick={luister} data-luistert={stand === "luistert" || undefined}>{stand === "luistert" ? "Klaar met praten" : "Praat"}</button>
        <p aria-live="polite">{label}</p>
        {beurten.length > 0 && <button type="button" onClick={() => setBeurten([])}>Wis gesprek</button>}
      </div>
      {beurten.length > 0 ? (
        <ol>
          {beurten.map((b, i) => <li key={i} data-nick={b.rol === "nick" || undefined}>{b.tekst}</li>)}
        </ol>
      ) : (
        <ul>
          {snel.map((v) => <li key={v}><button type="button" onClick={() => vraag(v)}>{v}</button></li>)}
        </ul>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          vraag(tekst);
        }}
      >
        <input value={tekst} onChange={(e) => setTekst(e.target.value)} aria-label="Vraag aan Greun" />
        <button type="submit">Vraag</button>
      </form>
      <p className="klein">Greun ziet je klanten en calculaties, zonder telefoon of e-mail, en past zelf niets aan.</p>
    </section>
  );
}
