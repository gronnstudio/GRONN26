import type { Metadata } from "next"
import { Moodboard } from "@/components/moodboard/moodboard"

// Een virtueel canvas waarop een klant foto's en notities neerlegt, schuift en
// naar Nick stuurt (Nick, 22 dec 2026). De link gaat mee in het antwoord op een
// aanvraag.
const BESCHRIJVING = "Leg foto's, schermafbeeldingen en notities voor je tuin of vijver op één canvas en stuur je moodboard naar GRØNN Studio."

export const metadata: Metadata = { title: "Moodboard", description: BESCHRIJVING, alternates: { canonical: "/moodboard" } }

export default function MoodboardPagina() {
  return <Moodboard />
}
