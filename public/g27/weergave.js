// Weergave en toegankelijkheid. Staat in de <head>: past de keuze toe voor de pagina verschijnt.
// Zelfde sleutel en namen als het dashboard en de kassa (gronn-weergave), zodat een keuze overal geldt.
const STANDAARD = { kleur: 'licht', kop: 'syne', tekst: 0, contrast: false, onderstreep: false, ruim: false, letter: false, beweging: false }
const TEKSTSTAPPEN = [100, 115, 130, 150]
const leesStand = () => { try { return { ...STANDAARD, ...JSON.parse(localStorage.getItem('gronn-weergave') || '{}') } } catch { return { ...STANDAARD } } }
const avond = () => { const u = new Date().getHours(); return u >= 19 || u < 7 }

function pasToe(s) {
  const html = document.documentElement
  for (const [k, aan] of Object.entries({
    donker: s.kleur === 'donker' || (s.kleur === 'auto' && avond()),
    contrast: s.contrast, onderstreep: s.onderstreep, ruim: s.ruim, letter: s.letter, montserrat: s.kop === 'montserrat', stil: s.beweging,
  })) html.classList.toggle(k, aan)
  html.style.setProperty('--t', TEKSTSTAPPEN[s.tekst] / 100)
  html.style.setProperty('--tk', 1 + s.tekst * .05)
}
function bewaarStand(s) {
  try { localStorage.setItem('gronn-weergave', JSON.stringify(s)) } catch {}
  pasToe(s)
}
pasToe(leesStand())
// Gewijzigd in een ander tabblad of in het kader (zie ga in basis.js)
addEventListener('storage', e => e.key === 'gronn-weergave' && pasToe(leesStand()))

// Minder beweging: dezelfde regels als wanneer het apparaat daarom vraagt. Die hoeven dus maar een keer in de css te staan.
if (leesStand().beweging) {
  const stil = regels => { for (const r of regels) {
    if (r.media && /reduced-motion: ?reduce/.test(r.media.mediaText)) r.media.mediaText = r.media.mediaText.replace(/\(prefers-reduced-motion: ?reduce\)/, 'all')
    else if (r.media && /reduced-motion: ?no-preference/.test(r.media.mediaText)) r.media.mediaText = 'not all'
    if (r.cssRules) stil(r.cssRules)
  } }
  for (const s of document.styleSheets) try { stil(s.cssRules) } catch {}
}
