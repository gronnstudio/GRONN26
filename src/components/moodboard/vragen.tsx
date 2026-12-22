"use client"

import { T, kies } from "@/components/taal"
import { useTaal } from "@/components/taal-klant"
import { MAX_ANTWOORD, MOODBOARD_VRAGEN, type Antwoorden } from "@/lib/data/moodboard-vragen"

/** Algemene vragen onder elk bord. De antwoorden horen bij het bord: ze worden ermee bewaard en verstuurd. */
export function Vragen({ antwoorden, zet, uit }: { antwoorden: Antwoorden; zet: (id: string, antwoord: string) => void; uit: boolean }) {
  const taal = useTaal()
  return (
    <section className="mb-stuur" aria-labelledby="mb-vragen-kop">
      <div>
        <h2 id="mb-vragen-kop" className="ls-h2">
          <T t={{ nl: "Vertel me over je tuin", en: "Tell me about your garden" }} />
        </h2>
        <p className="ls-body mb-uitleg">
          <T t={{ nl: "Hoe meer ik vooraf weet, hoe beter ik kan meedenken. Laat open wat niet van toepassing is of wat je nog niet weet.", en: "The more I know in advance, the better I can think along. Leave open what doesn't apply or what you don't know yet." }} />
        </p>
      </div>
      <div>
        {MOODBOARD_VRAGEN.map((g, i) => {
          const gedaan = g.vragen.filter((v) => antwoorden[v.id]?.trim()).length
          return (
            <details key={g.kop.nl} className="mb-groep" open={i === 0}>
              <summary>
                <T t={g.kop} />
                <span className="mb-telling">{kies({ nl: `${gedaan} van ${g.vragen.length} ingevuld`, en: `${gedaan} of ${g.vragen.length} answered` }, taal)}</span>
              </summary>
              <div className="mb-form mb-form-een">
                {g.vragen.map((v) => (
                  <label key={v.id}>
                    <span><T t={v.vraag} /></span>
                    <textarea rows={2} maxLength={MAX_ANTWOORD} value={antwoorden[v.id] ?? ""} onChange={(e) => zet(v.id, e.target.value)} disabled={uit} />
                  </label>
                ))}
              </div>
            </details>
          )
        })}
      </div>
    </section>
  )
}
