import type { Metadata } from "next"
import { Doe } from "@/components/crm/schil/venster"
import { Deel, Kop } from "@/components/crm/schil/delen"
import { lezersMail } from "@/lib/bevestiging"
import { MAILS, WELKOM } from "@/lib/data/mailing"
import { mailAan } from "@/lib/mail"
import { mailKlaarzetten, mailProef } from "../acties"

// De mails aan lezers (Nick, 28 dec 2026). Lezen, een proef naar jezelf, en klaarzetten als
// concept in Resend. Daar kies je zelf wanneer hij weggaat; vanaf hier gaat niets naar de lijst.
export const metadata: Metadata = { title: "Mailing" }
export const dynamic = "force-dynamic"

export default function Mailing() {
  return (
    <main className="nc">
      <Kop titel="Mailing" sub="Je leest de mails hier en verstuurt ze in Resend, onder Broadcasts." />
      <div className="stapel">
        {MAILS.map((m) => (
          <Deel key={m.id} titel={m.onderwerp}>
            <p>{m.wanneer}, aan {m.lijst === "Maandmail" ? "de betalende lezers" : "de gratis mailinglijst"}.</p>
            {mailAan() && (
              <p className="rij acties" style={{ justifyContent: "flex-start", marginTop: 12 }}>
                <Doe actie={mailProef.bind(null, m.id)} klaar="Proef staat in je mailbox" className="knop">Stuur mij een proef</Doe>
                {m.id !== WELKOM.id && <Doe actie={mailKlaarzetten.bind(null, m.id)} klaar="Staat als concept in Resend" className="knop">Zet klaar in Resend</Doe>}
              </p>
            )}
            <iframe title={`Voorbeeld: ${m.onderwerp}`} srcDoc={lezersMail(m).html} sandbox="" loading="lazy" className="mailvoorbeeld" />
          </Deel>
        ))}
      </div>
    </main>
  )
}
