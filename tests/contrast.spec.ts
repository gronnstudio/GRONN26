import { test, expect, type Page } from "./fixtures";

/* Contrastcheck naast elke ontwerpronde (Nick, 16 dec 2026: "hou contrast checker en
   toegankelijkheid ernaast! altijd!"). Zonder extra pakket: per zichtbaar tekstelement
   de eigen kleur tegen de eerste effen achtergrond eronder, volgens WCAG 2.2 AA
   (4,5:1, grote tekst 3:1). Tekst boven een foto of in een animatie halverwege
   (doorzichtig) slaan we over: die meet de schermafdruktest van het dock. */

type Fout = { tekst: string; ratio: number; nodig: number; kleur: string; grond: string };

async function meet(page: Page): Promise<Fout[]> {
  return page.evaluate(() => {
    // color-mix() geeft "color(srgb r g b / a)" met kanalen van 0 tot 1
    const rgb = (s: string) => {
      const n = (s.match(/[\d.]+/g) ?? []).map(Number);
      return s.startsWith("color(srgb") ? n.map((v, i) => (i < 3 ? v * 255 : v)) : n;
    };
    const lum = ([r, g, b]: number[]) => {
      const f = (c: number) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const meng = (voor: number[], achter: number[]) => {
      const a = voor[3] ?? 1;
      return [0, 1, 2].map((i) => voor[i] * a + achter[i] * (1 - a));
    };
    const fouten: { tekst: string; ratio: number; nodig: number; kleur: string; grond: string }[] = [];
    const vh = innerHeight;
    for (const el of document.querySelectorAll<HTMLElement>("main *, footer *")) {
      const eigen = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim().length > 1);
      if (!eigen) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > vh) continue;
      if (el.closest("[aria-hidden='true'], .sr-only, [hidden]")) continue;
      const onder = document.elementsFromPoint(Math.min(r.left + r.width / 2, innerWidth - 1), Math.min(Math.max(r.top + r.height / 2, 0), vh - 1));
      if (onder.some((n) => n.matches("img, picture, video, canvas"))) continue;
      let grond: number[] | null = null;
      let doorzichtig = false;
      for (let n: HTMLElement | null = el; n; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (Number(cs.opacity) < 0.99 || cs.visibility === "hidden") { doorzichtig = true; break; }
        if (cs.backgroundImage !== "none" || n.querySelector(":scope > img, :scope > picture, :scope > video")) { doorzichtig = true; break; }
        const bg = rgb(cs.backgroundColor);
        if (bg.length >= 3 && (bg[3] ?? 1) > 0.95) { grond = bg; break; }
        if (bg.length >= 4 && bg[3] > 0) { doorzichtig = true; break; }
      }
      if (doorzichtig) continue;
      grond ??= [255, 255, 255];
      const cs = getComputedStyle(el);
      const kleur = meng(rgb(cs.color), grond);
      const [a, b] = [lum(kleur), lum(grond)].sort((x, y) => y - x);
      const ratio = (a + 0.05) / (b + 0.05);
      const px = parseFloat(cs.fontSize);
      const groot = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700);
      const nodig = groot ? 3 : 4.5;
      if (ratio < nodig - 0.01) fouten.push({ tekst: el.textContent!.trim().slice(0, 50), ratio: Math.round(ratio * 100) / 100, nodig, kleur: cs.color, grond: `rgb(${grond.join(",")})` });
    }
    return fouten;
  });
}

for (const pad of ["/", "/prijzen", "/werk", "/over", "/moodboard"]) {
  for (const breed of [390, 1440]) {
    test(`contrast AA op ${pad} bij ${breed}px`, async ({ page }) => {
      await page.setViewportSize({ width: breed, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(pad, { waitUntil: "networkidle" });
      const hoog = await page.evaluate(() => document.documentElement.scrollHeight);
      const fouten = new Map<string, Fout>();
      for (let y = 0; y < hoog; y += 700) {
        await page.evaluate((y) => scrollTo(0, y), y);
        await page.waitForTimeout(120);
        for (const f of await meet(page)) fouten.set(f.tekst + f.kleur, f);
      }
      expect([...fouten.values()]).toEqual([]);
    });
  }
}
