import { createDecipheriv } from "node:crypto"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { PDFDocument, StandardFonts, rgb } from "pdf-lib"
import type { Gids } from "./data/gidsen"

// Elke gids krijgt bij het downloaden de naam van de koper onderaan elke pagina
// (eigenaar, 31 dec 2026: "Maak de pdf onleesbaar na delen? ... Een beveiliging").
// Een PDF onleesbaar maken na delen kan niet; een persoonlijke stempel maakt
// doorsturen wel persoonlijk. Zie ADR 0021.

/** De repo is openbaar: de gidsen staan er versleuteld in (scripts/gidsen-versleutel.mjs). */
export const gidsenAan = () => Buffer.from(process.env.GIDSEN_SLEUTEL ?? "", "base64").length === 32

async function lees(bestand: string) {
  const b = await readFile(join(process.cwd(), "prive/gidsen", `${bestand}.enc`))
  const d = createDecipheriv("aes-256-gcm", Buffer.from(process.env.GIDSEN_SLEUTEL ?? "", "base64"), b.subarray(0, 12))
  d.setAuthTag(b.subarray(12, 28))
  return Buffer.concat([d.update(b.subarray(28)), d.final()])
}

/** Helvetica kent alleen WinAnsi: wat daarbuiten valt, wordt een vraagteken. */
const winAnsi = (s: string) =>
  s
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?")

export async function stempel(g: Gids, koper: { naam: string; email: string; bestelling: string }) {
  const pdf = await PDFDocument.load(await lees(g.bestand))
  const letter = await pdf.embedFont(StandardFonts.Helvetica)
  const regel = winAnsi(`Gekocht door ${koper.naam.slice(0, 60)} (${koper.email.slice(0, 80)}) - bestelling ${koper.bestelling.slice(0, 8)} - alleen voor eigen gebruik`)
  for (const p of pdf.getPages()) {
    const { width } = p.getSize()
    const maat = 6.5
    const breed = letter.widthOfTextAtSize(regel, maat)
    p.drawText(regel, { x: Math.max(12, (width - breed) / 2), y: 12, size: maat, font: letter, color: rgb(0.45, 0.45, 0.45) })
  }
  pdf.setAuthor("Nick Peters, GRØNN Studio")
  pdf.setSubject(`Persoonlijk exemplaar voor ${winAnsi(koper.naam.slice(0, 60))}`)
  // Alleen het begin van het bestelnummer: het hele nummer is de downloadlink.
  pdf.setKeywords([`bestelling ${koper.bestelling.slice(0, 8)}`])
  return pdf.save()
}
