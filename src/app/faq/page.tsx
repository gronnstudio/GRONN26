import { REGENTUIN } from "@/components/landschap/beelden"
import type { Metadata } from "next"
import { faqSchema, faqVragen } from "@/components/faq/vragen"
import { VraagRegel } from "@/components/faq/vraag-regel"
import { Opening } from "@/components/wereld/opening"
import { T } from "@/components/taal"
import { ArchBlok } from "@/components/architect/architect"

export const metadata: Metadata = {
  title: "Veelgestelde vragen",
  description: "Wat een vijver of tuin bij mij kost, waar ik werk, hoe lang het duurt en hoe je begint.",
  alternates: { canonical: "/faq" },
}

// WF-032 in de taal van de voorpagina: donkere opening, dan alle vragen als
// rustige openklapbare regels (de eerste staat open), dan Kennismaken.
export default function FaqPagina() {
  const lijst = faqVragen()
  const lijstEn = faqVragen("en")
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema(lijst)).replace(/</g, "\\u003c") }}
      />
      {/* Eén lang woord per regel: op de telefoon iets kleiner, zodat het past. */}
      <div>
      <Opening
        vol={REGENTUIN}
        label={{ nl: "Vragen", en: "Questions" }}
        titel={{ nl: "Veelgestelde\nvragen", en: "Frequently\nasked\nquestions" }}
        zin={
          <T
            t={{
              nl: "Wat het kost, waar ik werk, hoe lang het duurt en hoe je begint.",
              en: "What it costs, where I work, how long it takes and how to start.",
            }}
          />
        }
      />
      </div>

      <div className="ls">
        <ArchBlok id="vragen" breed label={{ nl: "Vragen", en: "Questions" }} kop={{ nl: "Wat mensen vaak vragen.", en: "What people often ask." }}>
          <div>
            {lijst.map((v, i) => (
              <VraagRegel key={v.id} vraag={v} en={lijstEn[i]} open={i === 0} />
            ))}
          </div>
          <p className="lbl mt-4 max-w-[60ch] text-gedempt"><T t={{ nl: "Alle prijzen inclusief btw", en: "All prices include VAT" }} /></p>
        </ArchBlok>
      </div>

    </>
  )
}
