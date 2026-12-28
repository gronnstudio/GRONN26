import { readdirSync } from "node:fs"
import { join } from "node:path"

/** De adressen van de nieuwe site: elk HTML-bestand in public/g27 is een pagina. */
export function g27Paginas(): string[] {
  return readdirSync(join(process.cwd(), "public/g27"), { recursive: true })
    .map(String)
    .filter((f) => f.endsWith(".html"))
    .map((f) => `/${f.slice(0, -5)}`.replace(/\/index$/, "") || "/")
    .sort()
}

/** Het bestand achter een adres: / en /en zijn een index.html. */
export const g27Bestand = (pad: string) => `/g27${/^\/(en|de)?$/.test(pad) ? `${pad.replace(/\/$/, "")}/index` : pad}.html`
