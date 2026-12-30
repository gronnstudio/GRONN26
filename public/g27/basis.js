// Gedeeld door alle pagina's: menu, logo, zacht opkomen en één scroll-lus.
const TALEN = true
const RUST = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('stil')
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = (a, b, t) => a + (b - a) * t
const zacht = t => t * t * (3 - 2 * t)

// Taal: /en en /de zijn kopieën van deze pagina's (bron/vertaal.py). Teksten uit scripts gaan door T.
const TAALPAD = location.pathname.match(/^\/(en|de)(?=\/|$)/)?.[0] || ''
const T = s => window.WOORDEN?.[s] ?? s
const thuis = pad => TAALPAD + (TAALPAD && pad === '/' ? '' : pad)
const zonderTaal = pad => pad && (pad.replace(/^\/(en|de)(?=\/|$)/, '') || '/')

// Elke pagina loopt aan het eind over in de volgende (zie deur, onderaan). In dat voorproefje staat geen menu.
// Kijk je terug (EINDE), dan is het de vorige pagina zoals je hem achterliet: compleet, bij de voet, met het menu verborgen.
const EINDE = self !== top && name === 'einde'
// Speelt er geluid, dan opent de volgende pagina in een kader over deze heen (zie ga). Daarin is alles gewoon.
const KADER = self !== top && name === 'kader', HOOFD = self === top || KADER
const PROEF = !HOOFD && !EINDE
const DOOR = { '/': '/werk', '/werk': '/over', '/over': '/prijzen', '/prijzen': '/journaal', '/journaal': '/shop', '/shop': '/kennismaken' }
const HIER = location.pathname.slice(TAALPAD.length).replace(/(\/index)?(\.html)?$/, '').replace(/\/$/, '') || '/'
// Kom je via doorscrollen binnen, dan staat de tekst er al en komt hij niet nog eens op
if (PROEF || EINDE || sessionStorage.getItem('door') === HIER) {
  document.documentElement.classList.add('meteen')
  if (HOOFD) addEventListener('load', () => setTimeout(() => document.documentElement.classList.remove('meteen'), 600))
}
// Kom je door terugscrollen binnen, dan begin je bij de voet
const ONDERAAN = EINDE || sessionStorage.getItem('einde') === HIER
if (HOOFD) { sessionStorage.removeItem('door'); sessionStorage.removeItem('einde') }
else document.documentElement.classList.add(EINDE ? 'einde' : 'proef')

// Naar een andere pagina. Normaal laadt de browser die gewoon. Maar speelt er geluid of staat de site schermvullend, dan
// zou dat stoppen: dan blijft deze pagina staan en komt de volgende er in een kader overheen, met het juiste adres erboven.
const HIERHEEN = /^(\/(en|de))?(\/(werk|over|prijzen|journaal|shop|vijvers|kennismaken|privacy|voorwaarden|herroeping)(\/[^/]+)?)?\/?$/
const START = location.pathname
let raam, komt
function ga(adres, terug) {
  if (KADER) return parent.ga(adres)
  if (!raam && !terug && sessionStorage.getItem('geluid') !== '1' && !document.fullscreenElement) { location.href = adres; return }
  const nu = raam?.contentWindow || self
  if (!terug) {
    history.replaceState({ y: nu.scrollY }, '')
    history[adres === location.pathname ? 'replaceState' : 'pushState']({ y: 0 }, '', adres)
  }
  sessionStorage.setItem('van', nu.document.body.dataset.pagina)
  komt?.remove()
  const f = komt = Object.assign(document.createElement('iframe'), { name: 'kader', className: 'kader', src: adres, allow: 'fullscreen; clipboard-write' })
  // Pas laten zien als hij er staat, zodat er niets knippert
  f.addEventListener('load', () => {
    // Geen pagina van deze site (kassa, dashboard, foutmelding): dan gewoon openen
    if (!f.contentWindow?.ga) location.replace(adres)
    else klaar(f, terug)
  })
  document.body.append(f)
}
function klaar(f, terug) {
  if (f !== komt) return
  komt = null
  raam?.remove()
  raam = f
  f.classList.add('aan')
  document.querySelectorAll(':popover-open').forEach(p => p.hidePopover())
  document.title = f.title = f.contentDocument.title
  document.documentElement.classList.add('in-kader')
  if (terug) f.contentWindow.scrollTo(0, history.state?.y || 0)
  f.contentWindow.focus()
  // Safari op de iPhone kijkt alleen bij het opmaken of een kader kan scrollen: laat hem dat nu het in beeld is nog eens doen
  f.style.height = 'calc(100% - 1px)'
  requestAnimationFrame(() => requestAnimationFrame(() => { f.style.height = '' }))
}
if (KADER) document.fonts.ready.then(() => requestAnimationFrame(() => parent.klaar(frameElement, parent.history.state?.y)))
if (self === top) {
  const titel = document.title
  addEventListener('popstate', () => {
    if (location.pathname !== START) return ga(location.pathname + location.search, true)
    if (!raam && !komt) return
    komt?.remove(); raam?.remove()
    raam = komt = null
    document.title = titel
    document.documentElement.classList.remove('in-kader')
    // Zelfde herstel als bij de terugknop van de browser
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]')
  if (!a || !HOOFD || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download') || a.getAttribute('href')[0] === '#') return
  if (a.origin === location.origin && HIERHEEN.test(a.pathname)) { e.preventDefault(); ga(a.pathname + a.search + a.hash) }
  else if (KADER) a.target = '_top'
})

{
  const MENU = {
    home: [T('Home'), '/'],
    werk: [T('Werk'), '/werk'],
    studio: [T('Studio'), '/over'],
    prijzen: [T('Prijzen'), '/prijzen'],
    journaal: [T('Journaal'), '/journaal'],
    shop: [T('Shop'), '/shop'],
    kennismaken: [T('Kennismaken'), '/kennismaken'],
  }
  const ICOON = {
    werk: '<path d="M12 3v9M9 3h6M7 12h10v3a5 5 0 0 1-10 0z"/>',
    studio: '<circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/>',
    prijzen: '<path d="M4 4h8l8 8-8 8-8-8z"/><path d="M8.5 8.5h.01"/>',
    menu: '<path d="M7 7h.01M17 7h.01M7 17h.01M17 17h.01" stroke-width="4"/>',
    omhoog: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    weergave: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>',
    cookies: '<path d="M20.5 12.5a8.5 8.5 0 1 1-9-9 4.5 4.5 0 0 0 4.5 4.5 4.5 4.5 0 0 0 4.5 4.5z"/><path d="M8.5 10h.01M8.5 15h.01M13.5 14.5h.01" stroke-width="2.4"/>',
    toegankelijk: '<circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="7.4" r=".9" fill="currentColor"/><path d="M7.6 10.2l4.4 1 4.4-1M12 11.2v3l-2 4M12 14.2l2 4"/>',
  }
  const hier = document.body.dataset.pagina
  const icoon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICOON[n]}</svg>`
  const link = (id, klasse, inhoud, naam) => `<a class="${klasse}${id === hier ? ' hier' : ''}${id === 'kennismaken' ? ' kn' : ''}" href="${thuis(MENU[id][1])}"${id === hier ? ' aria-current="page"' : ''}${naam ? ` aria-label="${naam}"` : ''}>${inhoud}</a>`

  // Op de voorpagina staat de naam al groot in de opening.
  const logo = hier === 'home' ? '' : `<a class="logo" href="${thuis('/')}" aria-label="${T('GRØNN, naar de voorpagina')}"><img class="zwart" src="/g27/img/zwart.svg" alt=""><img class="wit" src="/g27/img/wit.svg" alt=""></a>`
  // De komeet: streepjes van uitgedoofd naar fel die samen over de rand lopen
  const komeet = `<svg class="komeet" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<rect width="100%" height="100%" pathLength="1" stroke-opacity="${((i + 1) / 14) ** 1.5}" stroke-dasharray="0 ${i * .01} .01 ${.99 - i * .01}"/>`).join('')}</svg>`
  const ring = (w, h) => `<svg class="ring" viewBox="0 0 ${w} ${h}" aria-hidden="true"><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="${h / 2 - 2}" pathLength="1"/></svg>`
  const golf = '<i class="golf" aria-hidden="true"><b></b><b></b><b></b><b></b></i>'
  const inhoud = document.querySelector('main')
  inhoud.id ||= 'inhoud'
  inhoud.tabIndex = -1
  document.body.insertAdjacentHTML('afterbegin', PROEF ? logo : `<a class="spring" href="#${inhoud.id}">${T('Naar de inhoud')}</a>
${logo}
<nav class="dock" aria-label="${T('Menu')}">
${komeet}<i class="wijzer" aria-hidden="true"></i>
${Object.keys(MENU).map(id => link(id, 'desk', MENU[id][0])).join('')}
${['werk', 'studio', 'prijzen'].map(id => link(id, 'tel', icoon(id), MENU[id][0])).join('')}
<button class="tel" type="button" popovertarget="menu" aria-label="${T('Menu')}">${icoon('menu')}</button>
<a class="tel omhoog" href="#top" aria-label="${T('Naar boven')}">${ring(56, 44)}${icoon('omhoog')}</a>
</nav>
<a class="boven omhoog" href="#top" aria-label="${T('Naar boven')}">${ring(56, 56)}${icoon('omhoog')}</a>
<div class="menu" id="menu" popover>${Object.keys(MENU).map(id => link(id, '', MENU[id][0])).join('')}<hr>
<button type="button" data-paneel="weergave">${T('Instellingen')}${icoon('weergave')}</button>
<button type="button" data-paneel="toegankelijk">${T('Toegankelijkheid')}${icoon('toegankelijk')}</button>
<button type="button" data-paneel="cookies">Cookies${icoon('cookies')}</button></div>
<div class="zij" role="group" aria-label="${T('Geluid en weergave')}">
<button type="button" data-geluid aria-pressed="false" aria-label="${T('Geluid')}">${golf}<span>${T('Geluid')}</span></button>
<button type="button" data-paneel="weergave" aria-label="${T('Instellingen')}">${icoon('weergave')}<span>${T('Instellingen')}</span></button>
<button type="button" data-paneel="toegankelijk" aria-label="${T('Toegankelijkheid')}">${icoon('toegankelijk')}<span>${T('Toegankelijkheid')}</span></button>
<button type="button" data-paneel="cookies" aria-label="Cookies">${icoon('cookies')}<span>Cookies</span></button>
</div>`)

  const io = new IntersectionObserver(rij => rij.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
  }), { rootMargin: '0px 0px -12% 0px' })
  // Tekst per woord in een masker; woorden op dezelfde regel komen samen omhoog
function regels(e) {
  e.classList.remove('op'); e.classList.add('regels')
  e.innerHTML = e.textContent.trim().split(/[ \n]+/).map(w => `<span class="m"><span>${w}</span></span>`).join(' ')
  const tel = () => { let y = null, r = -1; e.querySelectorAll('.m').forEach(m => { if (y === null || Math.abs(m.offsetTop - y) > 4) { r++; y = m.offsetTop } m.style.setProperty('--r', Math.min(r, 6)) }) }
  document.fonts.ready.then(tel); addEventListener('resize', tel)
}
if (!RUST) {
  document.querySelectorAll('li.op,.rij.op').forEach(e => { e.classList.remove('op'); e.querySelectorAll('h3,p').forEach(t => t.classList.add('op')) })
  document.querySelectorAll('h2.op,h3.op,p.op,.rg').forEach(regels)
}
document.querySelectorAll('.op,.regels:not(.rg)').forEach(e => io.observe(e))

  // Escape haalt een label bij de knoppen onderin weg, tot je er opnieuw op gaat staan
  const zij = document.querySelectorAll('.zij,.knopjes')
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.documentElement.classList.add('tipweg') })
  for (const e of ['pointerover', 'focusin']) zij.forEach(z => z.addEventListener(e, ev => { if (ev.target.localName !== 'span') document.documentElement.classList.remove('tipweg') }))

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]')
    if (!a || e.defaultPrevented) return
    e.preventDefault()
    const behavior = RUST ? 'auto' : 'smooth', doel = document.getElementById(a.hash.slice(1))
    if (a.className === 'spring') doel.focus()
    else if (doel && a.hash !== '#top') doel.scrollIntoView({ behavior })
    else scrollTo({ top: 0, behavior })
  })
}

// Foto's zijn niet op te slaan met rechtsklikken, vasthouden of slepen; ook niet als er een link of laag overheen ligt
for (const e of ['contextmenu', 'dragstart']) document.addEventListener(e, ev => {
  if (document.elementsFromPoint(ev.clientX, ev.clientY).slice(0, 6).some(n => /^(img|canvas|video|picture)$/.test(n.localName))) ev.preventDefault()
})

// Voet: gegevens kopiëren en aanmelden voor de mailinglijst (/api/mailinglijst in GRONN26, met bevestiging per mail)
const zeg = document.body.appendChild(Object.assign(document.createElement('p'), { className: 'stil-gezegd' }))
zeg.setAttribute('role', 'status')
for (const k of document.querySelectorAll('[data-kopie]')) {
  k.title = T('Kopieer')
  k.addEventListener('click', () => navigator.clipboard?.writeText(k.dataset.kopie).then(() => {
    k.classList.add('ok')
    zeg.textContent = T('Gekopieerd')
    setTimeout(() => { k.classList.remove('ok'); zeg.textContent = '' }, 1800)
  }, () => {}))
}
for (const f of document.querySelectorAll('.brief')) f.addEventListener('submit', async e => {
  e.preventDefault()
  const veld = f.elements.email, uit = f.querySelector('[role=status]'), knop = f.querySelector('button')
  const fout = t => { uit.textContent = t; veld.setAttribute('aria-invalid', 'true'); veld.focus() }
  veld.removeAttribute('aria-invalid')
  if (!veld.value || !veld.checkValidity()) return fout(T('Vul een geldig e-mailadres in.'))
  knop.disabled = true
  const goed = await fetch('/api/mailinglijst', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: veld.value }) }).then(r => r.ok, () => false)
  knop.disabled = false
  if (!goed) return fout(T('Aanmelden lukte niet. Probeer het later nog eens.'))
  f.reset()
  uit.textContent = T('Bijna klaar. Bevestig je aanmelding via de mail die ik je net stuurde.')
})

// Diensten die cookies plaatsen waarvoor toestemming nodig is, als { naam, script }. Nu geen, dus ook geen melding.
// Komt er een bij, zet hem hier (en in de privacyverklaring): dan vraagt de site het zelf en laadt het script pas na Toestaan.
const COOKIES = window.COOKIES || []

// Instellingen (taal, letter, kleur en geluid), toegankelijkheid en cookies. Toepassen en bewaren doet weergave.js.
if (HOOFD) {
  const keus = (naam, titel, rij) => `<fieldset><legend>${titel}</legend><div class="keus">${rij.map(([w, t]) => `<label><input type="radio" name="${naam}" value="${w}">${t}</label>`).join('')}</div></fieldset>`
  const schakel = (naam, titel) => `<label class="schakel"><span>${titel}</span><input type="checkbox" role="switch" name="${naam}"></label>`
  const VLAG = {
    nl: '<path fill="#f5f5f5" d="M0 0h24v24H0z"/><path fill="#ae1c28" d="M0 0h24v8H0z"/><path fill="#21468b" d="M0 16h24v8H0z"/>',
    en: '<path fill="#012169" d="M0 0h24v24H0z"/><path stroke="#fff" stroke-width="5" d="m0 0 24 24M24 0 0 24"/><path stroke="#c8102e" stroke-width="2" d="m0 0 24 24M24 0 0 24"/><path stroke="#fff" stroke-width="8" d="M12 0v24M0 12h24"/><path stroke="#c8102e" stroke-width="4.5" d="M12 0v24M0 12h24"/>',
    de: '<path fill="#000" d="M0 0h24v8H0z"/><path fill="#d00" d="M0 8h24v8H0z"/><path fill="#ffce00" d="M0 16h24v8H0z"/>',
  }
  const taal = (pad, naam, kort) => `<a href="${pad + (pad && HIER === '/' ? '' : HIER)}" lang="${kort}" hreflang="${kort}" aria-label="${kort.toUpperCase()}, ${naam}"${pad === TAALPAD ? ' aria-current="true"' : ''}><svg class="vlag" viewBox="0 0 24 24" aria-hidden="true">${VLAG[kort]}</svg>${kort.toUpperCase()}</a>`
  document.body.insertAdjacentHTML('beforeend', `<form class="paneel" id="weergave" popover aria-label="${T('Instellingen')}"><h2>${T('Instellingen')}</h2>
${TALEN ? `<fieldset><legend>${T('Taal')}</legend><div class="keus">${taal('', 'Nederlands', 'nl')}${taal('/en', 'English', 'en')}${taal('/de', 'Deutsch', 'de')}</div></fieldset>` : ''}
${keus('kop', T('Lettertype van de koppen'), [['syne', 'Syne'], ['montserrat', 'Montserrat']])}
${keus('kleur', T('Kleur'), [['licht', T('Licht')], ['donker', T('Donker')], ['auto', T('Auto')]])}
<p>${T('Auto: overdag licht, tussen 19:00 en 07:00 donker.')}</p>
<button type="button" class="schakel" data-geluid aria-pressed="false">${T('Geluid')}<i class="golf" aria-hidden="true"><b></b><b></b><b></b><b></b></i></button></form>
<div class="paneel" id="cookies" popover role="dialog" aria-label="Cookies"><h2>Cookies</h2>
${COOKIES.length ? `<p>${T('Mag deze site cookies plaatsen voor:')} ${COOKIES.map(c => c.naam).join(', ')}?</p>
<div class="toestaan"><button type="button" value="nee">${T('Weigeren')}</button><button type="button" value="ja">${T('Toestaan')}</button></div>` : `<p>${T('Deze site plaatst geen cookies. Je hoeft dus niets te accepteren of te weigeren.')}</p>
<p>${T('Alleen je eigen keuzes, zoals kleur en tekstgrootte, onthoudt je browser. Die blijven op je apparaat.')}</p>`}
<p><a href="${thuis('/privacy')}">${T('Privacyverklaring')}</a></p></div>
<form class="paneel" id="toegankelijk" popover aria-label="${T('Toegankelijkheid')}"><h2>${T('Toegankelijkheid')}</h2>
${keus('tekst', T('Tekstgrootte'), TEKSTSTAPPEN.map((p, i) => [i, p + '%']))}
${schakel('contrast', T('Meer contrast'))}${schakel('onderstreep', T('Links onderstrepen'))}${schakel('ruim', T('Meer ruimte tussen de regels'))}${schakel('letter', T('Eenvoudig lettertype'))}${schakel('beweging', T('Minder beweging'))}
<p>${T('Werkt er iets niet voor jou? Mail')} <a href="mailto:hello@gronn.studio">hello@gronn.studio</a>.</p>
<button type="button" class="herstel">${T('Standaard herstellen')}</button></form>`)
  const panelen = [...document.querySelectorAll('form.paneel')], knoppen = [...document.querySelectorAll('[data-paneel]')]
  const vul = () => { const s = leesStand(); for (const f of panelen) for (const i of f.elements) if (i.name) i.type === 'radio' ? i.checked = i.value === String(s[i.name]) : i.checked = s[i.name] }
  const kies = s => {
    const beweging = leesStand().beweging !== s.beweging
    bewaarStand(s)
    // De hele pagina is op beweging gebouwd: opnieuw laden is dan het eerlijkst. De browser onthoudt waar je was.
    if (beweging) location.reload()
  }
  for (const k of knoppen) k.addEventListener('click', () => { vul(); document.getElementById('menu')?.hidePopover(); document.getElementById(k.dataset.paneel).togglePopover() })
  for (const f of panelen) {
    f.addEventListener('submit', e => e.preventDefault())
    f.addEventListener('change', e => { const i = e.target; kies({ ...leesStand(), [i.name]: i.type === 'checkbox' ? i.checked : i.name === 'tekst' ? +i.value : i.value }) })
    f.addEventListener('toggle', e => { for (const k of knoppen) if (k.dataset.paneel === f.id) k.classList.toggle('open', e.newState === 'open') })
  }
  const koek = document.getElementById('cookies')
  koek.addEventListener('toggle', e => { for (const k of knoppen) if (k.dataset.paneel === 'cookies') k.classList.toggle('open', e.newState === 'open') })
  if (COOKIES.length) {
    const laad = () => { for (const c of COOKIES) document.head.append(Object.assign(document.createElement('script'), { src: c.script })) }
    const keuze = localStorage.getItem('gronn-cookies')
    if (keuze === 'ja') laad()
    if (!keuze) koek.showPopover()
    for (const k of koek.querySelectorAll('button')) k.addEventListener('click', () => {
      const eerst = localStorage.getItem('gronn-cookies')
      localStorage.setItem('gronn-cookies', k.value)
      koek.hidePopover()
      if (k.value === 'ja' && eerst !== 'ja') laad()
      // Wat al geladen was, is pas weg na opnieuw laden
      if (k.value === 'nee' && eerst === 'ja') location.reload()
    })
  }
  document.querySelector('.herstel').addEventListener('click', () => { const s = { ...leesStand(), ...STANDAARD, kleur: leesStand().kleur, kop: leesStand().kop }; kies(s); vul() })
  document.head.append(Object.assign(document.createElement('script'), { src: '/g27/geluid.js' }))
}

// De site als app op je telefoon. Android mag dat met één knop; een iPhone laat het alleen zelf doen, dus daar staat hoe.
// Alleen op de eerste pagina van een bezoek, niet bij het eerste bezoek en niet in de app zelf, en na het kruisje nooit meer.
if (self === top && matchMedia('(pointer: coarse)').matches && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches && !localStorage.getItem('gronn-app') && !sessionStorage.getItem('app')) {
  // Pas vanaf het tweede bezoek: bij het eerste viel hij over de kop van de pagina (Nick, 28 dec 2026).
  if (!sessionStorage.getItem('bezoek')) { sessionStorage.setItem('bezoek', '1'); localStorage.setItem('gronn-bezoeken', +localStorage.getItem('gronn-bezoeken') + 1) }
  const vaker = localStorage.getItem('gronn-bezoeken') > 1
  const meld = (tekst, vraag) => {
    sessionStorage.setItem('app', '1')
    document.body.insertAdjacentHTML('beforeend', `<div class="app" role="region" aria-label="${T('GRØNN als app')}"><img src="/apple-icon.png" alt=""><div><b>${T('GRØNN als app')}</b><p>${tekst}</p></div>
<button type="button" class="sluit" aria-label="${T('Melding sluiten')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>${vraag ? `<button type="button" class="haal">${T('Installeren')}</button>` : ''}</div>`)
    const vak = document.querySelector('.app')
    const dicht = () => { localStorage.setItem('gronn-app', '1'); vak.remove() }
    vak.querySelector('.sluit').addEventListener('click', dicht)
    vak.querySelector('.haal')?.addEventListener('click', () => { vraag.prompt(); dicht() })
  }
  const deel = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 6.5 12 3l4 3.5M8 10H6v11h12V10h-2"/></svg>'
  // In de browser van Instagram en Facebook kan het niet
  if (vaker && /iPhone|iPad|iPod/.test(navigator.userAgent) && !/Instagram|FBAN|FBAV/.test(navigator.userAgent)) setTimeout(() => meld(`${T('Tik op Deel')} ${deel} ${T('en kies ‘Zet op beginscherm’. Zie je Deel niet? Tik eerst op •••.')}`), 2500)
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); if (vaker && !document.querySelector('.app')) meld(T('Zet de site met één tik op je beginscherm.'), e) })
}

// Volledig scherm. Aan gaat het met de knop op Home (de iPhone kan het niet, daar staat hij er niet). Uit kan overal: de
// buitenste pagina zet er een sluitknop bij die blijft staan, ook als er een andere pagina in het kader komt. Escape werkt ook.
if (HOOFD) {
  const d = top.document, kan = document.querySelector('.vol'), sluit = () => { if (d.fullscreenElement) d.exitFullscreen().catch(() => {}) }
  // Met F11 aangezet is het van de browser en kan een pagina het niet uitzetten: dan zegt de knop welke toets het doet
  const f11 = top.matchMedia('(display-mode: fullscreen)')
  const toon = () => {
    const vol = !!d.fullscreenElement
    document.documentElement.classList.toggle('schermvol', vol)
    if (kan) {
      kan.hidden = !document.fullscreenEnabled
      kan.querySelector('span').textContent = !vol && f11.matches ? T('Sluit met F11') : T('Volledig scherm')
    }
  }
  if (!KADER) {
    document.body.insertAdjacentHTML('beforeend', `<button type="button" class="volsluit"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 3v4.5H3M17 7.5h-4.5V3M12.5 17v-4.5H17M3 12.5h4.5V17"/></svg><span>${T('Sluit volledig scherm')}</span></button>`)
    document.querySelector('.volsluit').addEventListener('click', sluit)
  }
  kan?.addEventListener('click', () => { if (!f11.matches) d.documentElement.requestFullscreen().catch(() => {}) })
  addEventListener('keydown', e => { if (e.key === 'Escape') sluit() })
  d.addEventListener('fullscreenchange', toon)
  f11.addEventListener('change', toon)
  toon()
}

// teken(scroll, breedte, hoogte) loopt alleen als er gescrold of van maat veranderd is
function lus(teken) {
  let bezig = 0
  const beeld = () => { bezig = 0; teken(scrollY, innerWidth, innerHeight) }
  const vraag = () => { bezig ||= requestAnimationFrame(beeld) }
  addEventListener('scroll', vraag, { passive: true })
  addEventListener('resize', vraag)
  addEventListener('load', vraag)
  document.fonts.ready.then(vraag)
  vraag()
}

// Kan de browser een beweging zelf aan de scroll hangen? Dan loopt hij los van het script en blijft hij soepel.
const SCROLLCSS = !RUST && CSS.supports('animation-timeline: view()')

// Een deel dat van rechts binnenschuift. Geeft terug hoe ver het is; zie .schuif in basis.css.
function schuif(el, y, hoogte) {
  const t = RUST ? 1 : klem((y - el.offsetTop) / hoogte)
  if (!RUST && !SCROLLCSS) el.firstElementChild.style.transform = t < 1 ? `translateX(${(1 - t) * 100}%)` : 'none'
  return t
}

// Het menu: de keuze schuift met de scroll van deze pagina naar de volgende. En de overgang zelf:
// scrol je bij de voet door, dan loopt de balk vol. Is hij vol, dan schuift de volgende pagina erover en ben je daar.
if (!PROEF) {
  const dock = document.querySelector('.dock'), keuze = dock.querySelector('.wijzer'), html = document.documentElement
  const vakken = [...dock.querySelectorAll('a:not(.omhoog),button')], id = document.body.dataset.pagina
  const PLEK = { '/': 'home', '/over': 'studio' }
  const na = RUST || navigator.connection?.saveData ? null : DOOR[HIER] || zonderTaal(document.querySelector('.volgend')?.getAttribute('href'))
  const naarId = na && (PLEK[na] || na.split('/')[1])
  const vak = i => vakken.find(v => v.offsetWidth && v.getAttribute('href') === thuis(i === 'home' ? '/' : i === 'studio' ? '/over' : '/' + i)) || vakken.find(v => v.offsetWidth && v.localName === 'button')
  const naamVan = pad => vakken.find(v => v.getAttribute('href') === thuis(pad))?.textContent || T('Home')
  let deur, frame, voet, rek, t = 0, weg = false, sinds = 0, vinger = false, stil
  // Terug: de pagina ervoor in dezelfde rij; van een project, stuk of pakket naar de lijst waar het bij hoort
  const terugPad = HIER === '/' ? null : Object.keys(DOOR).find(k => DOOR[k] === HIER) || (DOOR['/' + HIER.split('/')[1]] && '/' + HIER.split('/')[1]) || '/'
  let terugId = terugPad && (PLEK[terugPad] || terugPad.slice(1))
  let v = 0
  const doel = na || DOOR[HIER] || zonderTaal(document.querySelector('.volgend')?.getAttribute('href'))
  if (doel) {
    // De balk in de voet: hij zegt waar je heen gaat en loopt oranje vol terwijl je doorscrolt
    const naam = DOOR[HIER] ? naamVan(doel) : document.querySelector('.volgend strong').textContent
    document.querySelector('.voetnaam,.voet .regel,.eind .regel')?.insertAdjacentHTML('beforebegin', `<a class="verder" href="${thuis(doel)}"><span>${na ? T('Scroll door naar') : T('Verder naar')} <b></b></span><i aria-hidden="true"></i></a>`)
    const b = document.querySelector('.verder b')
    if (b) b.textContent = naam
  }
  if (na) {
    voet = document.querySelector('.voet')
    voet?.classList.add('vast')
    html.classList.add('met-deur')
    ;(voet || document.querySelector('main')).insertAdjacentHTML('afterend', '<div class="rek"></div><div class="deur" aria-hidden="true" inert></div>')
    deur = document.querySelector('.deur')
    rek = document.querySelector('.rek')
    addEventListener('touchstart', () => { vinger = true }, { passive: true })
    for (const e of ['touchend', 'touchcancel']) addEventListener(e, () => { vinger = false; wacht() }, { passive: true })
    deur.addEventListener('transitionend', () => { if (weg) ga(thuis(na)) })
  }
  // 100vh, springt niet mee met de adresbalk van de telefoon
  const begin = () => rek.offsetTop - deur.offsetHeight
  // Niet ver genoeg doorgescrold? Dan loopt de balk weer leeg en blijf je hier.
  function wacht() {
    clearTimeout(stil)
    stil = setTimeout(() => { if (!weg && !vinger && t > 0) scrollTo({ top: begin(), behavior: 'smooth' }) }, 700)
  }
  function kies() {
    const a = vak(id), b = v ? terugPad ? vak(terugId) : a : na ? vak(naarId) : a, u = zacht(v || t)
    keuze.hidden = !a
    if (!a) return
    keuze.style.cssText = `width:${mix(a.offsetWidth, b.offsetWidth, u)}px;transform:translateX(${mix(a.offsetLeft, b.offsetLeft, u)}px)`
  }
  // Na een klik in het menu schuift de keuze van de vorige plek hierheen
  const vorige = sessionStorage.getItem('van'), gelopen = html.classList.contains('meteen')
  if (!EINDE) addEventListener('pagehide', () => sessionStorage.setItem('van', id))
  if (vorige && !gelopen && !RUST && vak(vorige) && vak(id)) {
    const v = vak(vorige)
    keuze.style.cssText = `width:${v.offsetWidth}px;transform:translateX(${v.offsetLeft}px)`
    keuze.offsetWidth
    keuze.classList.add('glijdt')
    setTimeout(() => keuze.classList.remove('glijdt'), 700)
  }
  const terug = behavior => { weg = false; t = 0; deur.classList.remove('in'); scrollTo({ top: begin(), behavior }) }
  lus((y, W, H) => {
    html.classList.toggle('gescrold', y > 48)
    if (deur && !weg) {
      const van = begin(), nu = klem((y - van) / rek.offsetHeight)
      voet?.style.setProperty('--top', deur.offsetHeight - voet.offsetHeight + 'px')
      if (!EINDE && !frame && y > van - 2 * H) {
        frame = document.createElement('iframe')
        frame.src = thuis(na)
        frame.tabIndex = -1
        frame.title = ''
        deur.append(frame)
      }
      if (!t && nu) sinds = performance.now()
      // In één sprong of veeg naar het eind (End-toets, terugknop, harde veeg): blijf bij de voet
      if (nu - t > .7) return terug('instant')
      if (nu > .985 && performance.now() - sinds < 350) return terug('smooth')
      t = nu > .985 ? 1 : nu
      if (t) wacht()
      html.style.setProperty('--vol', t)
      if (t === 1) {
        weg = true
        clearTimeout(stil)
        sessionStorage.setItem('door', na)
        deur.classList.add('in')
      }
    }
    kies()
  })
  addEventListener('pageshow', e => { if (e.persisted && weg) terug('instant') })

  if (ONDERAAN) {
    // Pas als alles zijn hoogte heeft staat de voet goed; scrolt de bezoeker zelf al, dan blijven we eraf
    let zelf = false
    const zet = () => { if (!zelf) scrollTo(0, deur ? begin() : html.scrollHeight) }
    for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, () => { zelf = true }, { once: true, passive: true })
    zet()
    document.fonts.ready.then(zet)
    addEventListener('load', () => { zet(); requestAnimationFrame(zet) })
  }

  // Terug: bovenaan verder omhoog scrollen vult de balk. Vol, dan schuift de vorige pagina er van links overheen.
  // De knop naar boven doet mee: eerst naar boven, sta je daar al, dan naar de vorige pagina.
  // Met de vinger is een korte trek vernieuwen, zoals in elke app; wie doortrekt gaat terug. Op Home is er alleen vernieuwen.
  let trek = null
  if (!EINDE) {
    document.body.insertAdjacentHTML('beforeend', `<div class="terug" aria-hidden="true"><span>${T('Terug naar')} <b></b></span><p><b></b><small></small></p><i></i></div><div class="deur links" aria-hidden="true" inert></div>`)
    const balk = document.querySelector('.terug'), links = document.querySelector('.deur.links'), knoppen = document.querySelectorAll('.omhoog')
    let gaat = false, leeg, terugFrame, huis = false, getikt = -1e3
    balk.querySelector('b').textContent = naamVan(terugPad)
    html.classList.toggle('kan-terug', !!terugPad)
    const laad = () => {
      if (!terugPad || terugFrame || navigator.connection?.saveData) return
      terugFrame = document.createElement('iframe')
      if (!huis) terugFrame.name = 'einde'
      terugFrame.src = thuis(huis ? '/' : terugPad)
      terugFrame.tabIndex = -1
      links.append(terugFrame)
    }
    const weer = () => {
      const pad = huis ? '/' : terugPad
      sessionStorage.setItem('door', pad)
      if (!huis) sessionStorage.setItem('einde', pad)
      ga(thuis(pad))
    }
    // Twee keer snel tikken op de knop: niet een pagina terug maar naar het begin van Home
    const naarHuis = () => {
      huis = true
      terugId = 'home'
      balk.querySelector('b').textContent = naamVan('/')
      terugFrame?.remove()
      terugFrame = null
    }
    const zetV = (nu, rustig) => {
      v = klem(nu)
      html.classList.toggle('rustig', !!rustig)
      html.classList.toggle('trekt', v > 0)
      html.style.setProperty('--terug', v)
      kies()
    }
    const los = () => { clearTimeout(leeg); if (!gaat && v) { keuze.classList.add('glijdt'); zetV(0, true); setTimeout(() => keuze.classList.remove('glijdt'), 700) } }
    trek = (stuk, vast) => {
      if (gaat) return
      laad()
      if (!vast) html.classList.remove('veeg')
      zetV(v + stuk)
      clearTimeout(leeg)
      if (v === 1 && terugPad) {
        gaat = true
        if (RUST) return weer()
        links.classList.add('in')
        links.addEventListener('transitionend', weer, { once: true })
      } else if (!vast) leeg = setTimeout(los, 700)
    }
    const FRIS = .25
    const ververs = () => {
      gaat = true
      balk.querySelector('p').textContent = T('Vernieuwen')
      // Speelt er geluid, dan mag deze pagina niet weg: de verse komt er in een kader overheen
      if (self === top && html.classList.contains('klinkt')) ga(location.pathname + location.search)
      else location.reload()
    }
    // Vinger: alleen als de veeg bovenaan begint, zodat uitlopen naar boven niets doet
    addEventListener('touchstart', e => {
      if (gaat || scrollY > 1 || e.touches.length > 1 || html.querySelector(':popover-open')) return
      const { clientX: x, clientY: y } = e.touches[0]
      let laatst = 0
      const beweeg = e => {
        const dy = e.touches[0].clientY - y, dx = e.touches[0].clientX - x
        if (!laatst && (dy < 8 || Math.abs(dx) > dy)) return
        if (e.cancelable) e.preventDefault()
        const nu = Math.max(0, dy - 8) / (innerHeight * .38)
        html.classList.add('veeg')
        trek(nu - laatst, true)
        laatst = nu
        if (gaat) return
        const [groot, klein] = balk.querySelector('p').children
        groot.textContent = v < FRIS ? T('Trek om te vernieuwen') : T('Laat los om te vernieuwen')
        klein.textContent = terugPad ? T('Trek door naar') + ' ' + naamVan(terugPad) : ''
      }
      const klaar = e => {
        removeEventListener('touchmove', beweeg); removeEventListener('touchend', klaar); removeEventListener('touchcancel', klaar)
        if (!gaat && laatst && v >= FRIS && e.type === 'touchend') return ververs()
        los()
      }
      addEventListener('touchmove', beweeg, { passive: false })
      addEventListener('touchend', klaar)
      addEventListener('touchcancel', klaar)
    }, { passive: true })
    if (terugPad) for (const k of knoppen) k.addEventListener('click', e => {
      const dubbel = e.timeStamp - getikt < 450
      getikt = e.timeStamp
      if (gaat || huis) return e.preventDefault()
      html.classList.remove('veeg')
      if (dubbel) naarHuis()
      else if (scrollY > 48) return
      e.preventDefault()
      if (RUST) return void setTimeout(() => { if (dubbel || !huis) weer() }, dubbel ? 0 : 450)
      laad()
      const start = performance.now(), van = v
      const vul = nu => { const p = klem((nu - start) / 650); trek(mix(van, 1, zacht(p)) - v, true); if (p < 1 && !gaat) requestAnimationFrame(vul) }
      requestAnimationFrame(vul)
    })
    let hoog
    if (terugPad) lus(y => {
      if (y < innerHeight && y > 0) laad()
      const nu = y > 48
      if (nu !== hoog) for (const k of knoppen) k.setAttribute('aria-label', nu ? T('Naar boven') : T('Terug naar') + ' ' + naamVan(terugPad))
      hoog = nu
    })
    addEventListener('pageshow', e => { if (e.persisted) { gaat = false; if (huis) location.reload(); links.classList.remove('in'); zetV(0) } })
  }

  // Muis en trackpad: het wiel geeft een doel, de pagina loopt daar rustig heen en nooit sneller dan SNEL schermen
  // per seconde. Zo vliegt een los draaiend wiel niet over drie delen heen. Boven en bij de voet stopt hij eerst.
  const SNEL = 1.8, VOORUIT = .7
  if (!RUST && !EINDE && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    let naar = null, traag = 110, plek = 0, vorig = 0, laatste = 0, vanBoven = 0, vanVoet = 0
    const loop = nu => {
      if (naar === null) return
      // Iets anders verzet de pagina (toets, scrollbalk, knop): dan laten wij los
      if (Math.abs(scrollY - plek) > 3) { naar = null; return }
      const dt = klem(nu - vorig, 0, 50), stap = (naar - plek) * (1 - Math.exp(-dt / traag)), max = SNEL * innerHeight * dt / 1000
      vorig = nu
      plek += klem(stap, -max, max)
      if (Math.abs(naar - plek) < .5) plek = naar
      scrollTo(0, plek)
      if (plek === naar) naar = null
      else requestAnimationFrame(loop)
    }
    addEventListener('wheel', e => {
      if (e.defaultPrevented || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      for (let n = e.target; n && n !== document.body && n !== html; n = n.parentElement)
        if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return
      e.preventDefault()
      const H = innerHeight, d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? H : 1), nu = performance.now()
      // Een trackpad loopt zelf al vloeiend uit: die volgen we op de voet, een muiswiel met zijn grote stappen strijken we glad
      traag = Math.abs(d) < 40 ? 45 : 110
      const voetPlek = deur ? begin() : Infinity
      // Een vlaag stopt eerst bovenaan of bij de voet. Wie daar doorscrolt gaat na een tel vanzelf verder.
      const nieuw = e.timeStamp - laatste > 180, mag = sinds => sinds && (nieuw || e.timeStamp - sinds > 350)
      laatste = e.timeStamp
      vanBoven = scrollY < 1 ? vanBoven || e.timeStamp : 0
      vanVoet = scrollY > voetPlek - 2 ? vanVoet || e.timeStamp : 0
      const magTerug = v || mag(vanBoven), magDoor = t || mag(vanVoet)
      if (weg) return
      if (scrollY < 1 && d < 0) { if (magTerug && terugPad) trek?.(-d / (H * .75)); return }
      if (v && d > 0) return trek(-d / (H * .75))
      const loopt = naar !== null
      if (!loopt) { plek = scrollY; vorig = nu }
      const eind = html.scrollHeight - H
      naar = klem(klem((loopt ? naar : plek) + d, plek - VOORUIT * H, plek + VOORUIT * H), 0, magDoor ? eind : Math.min(eind, voetPlek))
      if (!loopt) requestAnimationFrame(loop)
    }, { passive: false })
  }
}

// Logo wit zodra een van deze donkere vlakken erachter ligt
function donker(vlakken, y = 36) {
  document.body.classList.toggle('op-donker', [...vlakken].some(v => {
    const b = v.getBoundingClientRect()
    return b.top <= y && b.bottom >= y
  }))
}
