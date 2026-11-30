import type { Metadata } from "next"
import { Opening } from "@/components/wereld/opening"
import { T } from "@/components/taal"
import { QrBoom } from "@/components/qr-boom/qr-boom"

export const metadata: Metadata = {
  title: "QR-boom",
  description: "Maak van een link een QR-code van bladeren. Tik erop en hij groeit uit tot een boom.",
  robots: { index: false, follow: true },
}

// /qr (eigenaar, 30 nov 2026): gereedschap voor borden en kaartjes, niet in
// het menu of de sitemap.
export default function QrPagina() {
  return (
    <>
      <Opening
        label={{ nl: "Gereedschap", en: "Tool" }}
        titel={{ nl: "Een QR-code\ndie groeit.", en: "A QR code\nthat grows." }}
        zin={
          <T
            t={{
              nl: "Plak een link en kies een seizoen. De code is van bladeren en aarde en blijft gewoon scanbaar.",
              en: "Paste a link and pick a season. The code is made of leaves and soil and still scans as usual.",
            }}
          />
        }
      />
      <div className="wrap">
        <QrBoom />
      </div>
    </>
  )
}
