import { MAANPOORT } from "@/components/landschap/beelden"
import type { Metadata } from "next"
import { KennismakenFormulier } from "@/components/kennismaken/formulier"
import { Opening } from "@/components/wereld/opening"
import Link from "next/link"
import { T } from "@/components/taal"
import { ArchBlok } from "@/components/architect/architect"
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
        <ArchBlok id="formulier" label={{ nl: "Kennismaken", en: "Get in touch" }} kop={{ nl: "Stuur een bericht.", en: "Send a message." }} zin={{ nl: "Een paar vragen, dan weet ik genoeg om je goed te antwoorden.", en: "A few questions, then I know enough to answer you properly." }}>
        <div className="ls-kennis">
        {/* wie al weet wat hij wil, gaat meteen door naar de aanvraag (eigenaar, 14 nov 2026) */}
        <p className="mb-[clamp(32px,4vw,56px)] max-w-[46ch] text-gedempt">
          <T t={{ nl: "Weet je al wat je wilt laten maken?", en: "Already know what you want built?" }} />{" "}
          <Link href="/start-een-project" transitionTypes={["schuif"]} className="text-inkt underline decoration-1 underline-offset-4">
            <T t={{ nl: "Start meteen een project", en: "Start a project right away" }} />
          </Link>
        </p>
        <KennismakenFormulier />
        </div>
        </ArchBlok>
      </div>
    </>
  )
}
