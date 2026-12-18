import { MAANPOORT } from "@/components/landschap/beelden"
import type { Metadata } from "next"
import { KennismakenFormulier } from "@/components/kennismaken/formulier"
import { Opening } from "@/components/wereld/opening"
import Link from "next/link"
import { T } from "@/components/taal"
import "@/components/landschap/vergelijk.css"
import { KENNISMAKING_VRIJBLIJVEND } from "@/lib/data/teksten"

// WF-023 Kennismaken, met de staten na verzenden uit WF-034. De opening in
// de taal van de voorpagina; het formulier staat in een architect-blok, zoals
// elke pagina (15 dec 2026).
export const metadata: Metadata = {
  title: "Kennismaken",
  description: KENNISMAKING_VRIJBLIJVEND.nl,
}

export default function Kennismaken() {
  return (
    <>
      <div className="ls">
        <Opening
          vol={MAANPOORT}
          label={{ nl: "Kennismaken", en: "Get in touch" }}
          titel={{ nl: "Vertel wat je buiten wilt.", en: "Tell me what you want outside." }}
          zin={<T t={{ nl: "Ik reageer meestal binnen twee werkdagen.", en: "I usually reply within two working days." }} />}
        />
        {/* Understory en Clearpath (Nick, 16 dec 2026): een kop in twee tinten, de
            routes links en het formulier rechts in een rustige kaart met alleen lijnen. */}
        <section id="formulier" className="ls-raster ls-sectie km" aria-labelledby="km-kop">
          <div className="km-kop">
            <h2 id="km-kop" className="ls-h1 vg-kop">
              <T t={{ nl: "Een tuin begint", en: "A garden starts" }} /> <span className="vg-grijs"><T t={{ nl: "met één bericht.", en: "with one message." }} /></span>
            </h2>
            {/* wie al weet wat hij wil, gaat meteen door naar de aanvraag (eigenaar, 14 nov 2026) */}
            <p className="ls-body km-zin">
              <T t={{ nl: "Een paar vragen, dan weet ik genoeg om je goed te antwoorden. Weet je al wat je wilt laten maken?", en: "A few questions, then I know enough to answer you properly. Already know what you want built?" }} />{" "}
              <Link href="/start-een-project" transitionTypes={["schuif"]} className="ca-link">
                <T t={{ nl: "Start meteen een project", en: "Start a project right away" }} />
              </Link>
            </p>
          </div>
          <div className="ls-kennis km-binnen">
            <KennismakenFormulier />
          </div>
        </section>
      </div>
    </>
  )
}
