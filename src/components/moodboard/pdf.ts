import { verklein } from "./beeld"

// Een pdf op het moodboard: elke pagina wordt in de browser een JPG, net als
// een foto (ADR 0016). pdf.js wordt pas geladen als iemand een pdf kiest.

export const MAX_PAGINAS = 10

export const isPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name)

/** De eerste pagina's, hooguit `ruimte`. `rest` is het aantal pagina's dat niet meeging. */
export async function pdfPaginas(bestand: File, ruimte: number): Promise<{ paginas: { beeld: Blob; b: number; h: number }[]; rest: number }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs")
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString()
  const taak = pdfjs.getDocument({ data: new Uint8Array(await bestand.arrayBuffer()), wasmUrl: "/pdfjs/" })
  try {
    const pdf = await taak.promise
    const aantal = Math.min(pdf.numPages, MAX_PAGINAS, ruimte)
    const paginas = []
    for (let n = 1; n <= aantal; n++) {
      const pagina = await pdf.getPage(n)
      const maat = pagina.getViewport({ scale: 1 })
      const viewport = pagina.getViewport({ scale: 1800 / Math.max(maat.width, maat.height) })
      const doek = document.createElement("canvas")
      doek.width = Math.max(1, Math.round(viewport.width))
      doek.height = Math.max(1, Math.round(viewport.height))
      await pagina.render({ canvas: doek, viewport }).promise
      const png = await new Promise<Blob>((klaar, mis) => doek.toBlob((b) => (b ? klaar(b) : mis(new Error("leeg")))))
      paginas.push(await verklein(png))
      doek.width = doek.height = 0 // geeft het geheugen op een iPhone meteen terug
      pagina.cleanup()
    }
    return { paginas, rest: pdf.numPages - aantal }
  } finally {
    await taak.destroy()
  }
}
