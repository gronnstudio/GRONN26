import { expect, test } from "@playwright/test"
import { birdAdres, haalBerichten, naarE164, schoonBericht, voegSamen } from "../src/lib/crm/whatsapp"

// WhatsApp via Bird, zonder netwerk: nummers, berichten en ophalen per pagina.

const ruw = (id: string, over: object = {}) => ({ id, direction: "inbound", status: "received", created_at: "2026-12-23T10:00:00Z", from: { phone_number: "+31612345678" }, to: { phone_number: "+31600000000" }, text: { body: `hoi ${id}` }, ...over })

test("telefoonnummers zoals klanten ze schrijven", () => {
  for (const n of ["06 12345678", "06-12345678", "+31 6 12345678", "0031612345678", "31612345678", "+31 (0)6 12345678"]) expect(naarE164(n), n).toBe("+31612345678")
  expect(naarE164("+32 470 12 34 56")).toBe("+32470123456")
  for (const n of ["", "onbekend", "12345", "612345678"]) expect(naarE164(n), n).toBeNull()
})

test("berichten: tekst, foto met bijschrift, groep en mislukt", () => {
  expect(schoonBericht(ruw("a"))).toEqual({ id: "a", datum: "2026-12-23T10:00:00.000Z", van: "klant", tekst: "hoi a" })
  expect(schoonBericht(ruw("b", { text: undefined, direction: "outbound", status: "delivered", image: { caption: "De vijver" } }))).toMatchObject({ van: "nick", soort: "Foto", tekst: "De vijver" })
  expect(schoonBericht(ruw("c", { to: { group_id: "wag_1" } }))).toBeNull()
  expect(schoonBericht(ruw("d", { status: "failed" }))).toBeNull()
  expect(schoonBericht(ruw("e", { created_at: "onzin" }))).toBeNull()
  expect(schoonBericht(null)).toBeNull()
})

test("samenvoegen: elk bericht één keer, nieuwste eerst", () => {
  const b = (id: string, datum: string) => ({ id, datum, van: "klant" as const, tekst: "" })
  expect(voegSamen([b("1", "2026-12-01"), b("2", "2026-12-02")], [b("2", "2026-12-02"), b("3", "2026-12-03")]).map((x) => x.id)).toEqual(["3", "2", "1"])
})

test("ophalen: beide kanten, volgende pagina, juiste regio en een fout bij een weigering", async () => {
  expect(birdAdres("bk_eu1_geheim")).toBe("https://eu1.platform.bird.com/v1/whatsapp/messages")
  expect(birdAdres("iets anders")).toBeNull()
  const gevraagd: URL[] = []
  const nep = (async (u: string) => {
    const url = new URL(u)
    gevraagd.push(url)
    if (url.searchParams.get("direction") === "outbound") return Response.json({ data: [ruw("uit", { direction: "outbound", status: "read", created_at: "2026-12-23T12:00:00Z" })], next_cursor: null })
    return Response.json(url.searchParams.has("starting_after") ? { data: [ruw("in2")], next_cursor: null } : { data: [ruw("in1", { created_at: "2026-12-23T11:00:00Z" })], next_cursor: "p2" })
  }) as typeof fetch
  expect((await haalBerichten("+31612345678", "bk_eu1_x", nep)).map((b) => b.id)).toEqual(["uit", "in1", "in2"])
  expect(gevraagd).toHaveLength(3)
  expect(gevraagd.every((u) => (u.searchParams.get("from") ?? u.searchParams.get("to")) === "+31612345678")).toBe(true)
  await expect(haalBerichten("+31612345678", "bk_eu1_x", (async () => new Response(null, { status: 401 })) as typeof fetch)).rejects.toThrow("401")
})
