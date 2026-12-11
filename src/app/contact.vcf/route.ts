import { readFileSync } from "node:fs"
import { join } from "node:path"
import { bouwVcard } from "@/lib/vcard"

// De contactkaart, bij het bouwen opgebouwd uit business.ts — zo kan hij
// niet afwijken van voettekst, juridische pagina's en JSON-LD. Met Nicks foto
// (11 dec 2026), zodat hij in de contacten van de klant een gezicht heeft.
// "inline": op de iPhone opent Safari en de browser in WhatsApp dan meteen de
// kaart met "Maak nieuw contact"; Android geeft hem aan de Contacten-app.
export const dynamic = "force-static"

export function GET() {
  const foto = readFileSync(join(process.cwd(), "public/nick/contactfoto.jpg")).toString("base64")
  return new Response(bouwVcard(foto), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": 'inline; filename="gronn-studio.vcf"',
    },
  })
}
