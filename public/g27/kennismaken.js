// Kennismakingsformulier. Gaat rechtstreeks vanuit de browser naar FormSubmit (die weigert servers).
// Lukt verzenden niet, dan opent een e-mail met dezelfde tekst.
{
  const MAIL = 'hello@gronn.studio'
  const plek = document.getElementById('plek'), form = plek.querySelector('form'), knop = form.querySelector('.knop')
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('h1').classList.add('in')))

  // ?dienst=vijver kiest het onderwerp alvast
  const dienst = new URLSearchParams(location.search).get('dienst')
  const keuze = dienst && [...form.soort].find(k => k.dataset.id === dienst)
  if (keuze) keuze.checked = true

  // ?pakket=vlinderborder komt uit de shop: onderwerp en eerste zin staan dan klaar
  const PAKKET = {
    vlinderborder: T('de vlinderborder'), schaduwborder: T('de schaduwborder'), vijverrand: T('het pakket vijverrand'), 'droge-border': T('de droge border'),
    inheemse: T('de inheemse border'), plukborder: T('de plukborder'), 'witte-border': T('de witte border'), 'eetbare-border': T('de eetbare border'),
    'compost-dennenschors': T('compost met dennenschors'), 'compost-franse-schors': T('compost met Franse schors'), 'op-maat': T('een border op maat'),
  }
  const pakket = PAKKET[new URLSearchParams(location.search).get('pakket')]
  if (pakket) {
    [...form.soort].find(k => k.dataset.id === 'border').checked = true
    form.bericht.value = T('Ik heb interesse in {}.').replace('{}', pakket) + ' '
  }

  const REGELS = {
    naam: v => v ? '' : T('Vul je naam in.'),
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : T('Vul een e-mailadres in, zoals naam@voorbeeld.nl.'),
    budget: v => v ? '' : T('Kies je budget.'),
    bericht: v => v ? '' : T('Vertel kort wat er speelt.'),
  }
  const waarde = n => (new FormData(form).get(n) || '').trim()
  function controleer(n) {
    const fout = REGELS[n](waarde(n)), veld = form.elements[n]
    document.getElementById(n + '-fout').textContent = fout
    if (veld.tagName) veld.setAttribute('aria-invalid', !!fout)
    return fout
  }
  for (const n of ['naam', 'email', 'bericht']) {
    form.elements[n].addEventListener('blur', () => waarde(n) && controleer(n))
    form.elements[n].addEventListener('input', () => form.elements[n].getAttribute('aria-invalid') === 'true' && controleer(n))
  }
  form.budget.forEach(k => k.addEventListener('change', () => controleer('budget')))

  // De foto en de kopie voor het dashboard bestaan alleen waar GRONN26 draait, niet op de losse preview.
  const APP = !location.hostname.startsWith('g27')
  let foto = null, bezig = null
  const fotoveld = document.getElementById('foto'), stand = document.getElementById('foto-stand')
  fotoveld.closest('[hidden]').hidden = !APP

  async function verklein(bestand) {
    const beeld = await createImageBitmap(bestand), doek = document.createElement('canvas')
    const s = Math.min(1, 1600 / Math.max(beeld.width, beeld.height))
    doek.width = Math.round(beeld.width * s)
    doek.height = Math.round(beeld.height * s)
    doek.getContext('2d').drawImage(beeld, 0, 0, doek.width, doek.height)
    return new Promise((ja, nee) => doek.toBlob(b => b ? ja(b) : nee(Error('leeg')), 'image/jpeg', .85))
  }
  async function stuurFoto(bestand) {
    foto = null
    stand.textContent = T('Je foto wordt verstuurd…')
    try {
      const body = new FormData()
      body.append('foto', await verklein(bestand), 'vijver.jpg')
      const r = await fetch('/api/vijverfoto', { method: 'POST', body })
      const uit = r.ok && await r.json()
      if (!uit?.id) throw 0
      foto = uit
      stand.textContent = T('Foto ontvangen. Hij gaat mee met je bericht.')
    } catch {
      stand.textContent = T('Deze foto lukte niet. Probeer een andere, of stuur hem via WhatsApp.')
    }
  }
  fotoveld.addEventListener('change', () => { if (fotoveld.files[0]) bezig = stuurFoto(fotoveld.files[0]) })

  function melding(kop, tekst, link, naam) {
    plek.innerHTML = `<div class="klaar" role="status"><h2 class="stip" tabindex="-1"></h2><p></p><a class="link"></a></div>`
    const h = plek.querySelector('h2'), a = plek.querySelector('a')
    h.textContent = kop
    plek.querySelector('p').textContent = tekst
    a.href = link
    a.textContent = naam
    h.focus({ preventScroll: true })
    plek.scrollIntoView({ block: 'center', behavior: RUST ? 'auto' : 'smooth' })
  }
  // Een eigen adres na een echte aanvraag: daarop telt Google Ads
  const klaar = () => { location.href = TAALPAD + '/kennismaken/bedankt' }

  // Eén vraag tegelijk. De knop onderaan is Volgende tot de laatste vraag; dan verstuurt hij.
  const stappen = [...form.querySelectorAll('.stap')], ver = form.querySelector('.ver'), terug = form.querySelector('.knoppen .link')
  const IN_STAP = [[], ['budget'], ['bericht'], ['naam', 'email']]
  let stap = 0
  function toon(nr, focus) {
    stap = nr
    const over = stappen.length - 1 - nr
    stappen.forEach((s, i) => { s.hidden = i !== nr })
    ver.hidden = false
    ver.querySelector('p').textContent = over > 1 ? T('Nog {} vragen hierna').replace('{}', over) : over ? T('Nog één vraag hierna') : T('Laatste vraag')
    ver.style.setProperty('--deel', (nr + 1) / stappen.length * 100 + '%')
    knop.textContent = over ? T('Volgende') : T('Verstuur')
    terug.hidden = !nr
    if (!focus) return
    const v = stappen[nr].querySelector('input:checked,input,textarea')
    v.focus({ preventScroll: true })
    if (ver.getBoundingClientRect().top < 0) ver.scrollIntoView({ block: 'center' })
  }
  terug.addEventListener('click', () => toon(stap - 1, true))
  toon(keuze || pakket ? 1 : 0)

  form.addEventListener('submit', async e => {
    e.preventDefault()
    if (stap < stappen.length - 1) {
      const mis = IN_STAP[stap].filter(controleer)[0]
      if (!mis) return toon(stap + 1, true)
      const f = form.elements[mis]
      return (f.tagName ? f : f[0]).focus()
    }
    if (waarde('website')) return klaar() // alleen bots vullen dit in
    const fouten = Object.keys(REGELS).filter(controleer)
    if (fouten.length) {
      const f = form.elements[fouten[0]]
      toon(IN_STAP.findIndex(s => s.includes(fouten[0])))
      return (f.tagName ? f : f[0]).focus()
    }
    knop.disabled = true
    knop.textContent = T('Versturen…')
    await bezig
    const tekst = [
      ['Vraag', 'soort'], ['Budget', 'budget'], ['Naam', 'naam'], ['E-mail', 'email'], ['Telefoon', 'telefoon'], ['Adres of plaats', 'plaats'],
    ].filter(([, n]) => waarde(n)).map(([k, n]) => `${k}: ${waarde(n)}`).join('\n') + (TAALPAD ? `\nTaal: ${document.documentElement.lang}` : '') + '\n\n' + waarde('bericht')
      + (foto ? `\n\nFoto: https://gronn.studio/api/vijverfoto?id=${foto.id} (alleen ingelogd te zien)` : '')
      + (foto?.inschatting ? `\nEerste inschatting (automatisch): ${foto.inschatting}` : '')
    const onderwerp = `Kennismaking: ${waarde('soort')}`
    // Kopie voor het dashboard. Mislukt die, dan komt de mail nog steeds.
    if (APP) fetch('/api/aanvraag', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ naam: waarde('naam'), contact: waarde('telefoon') || waarde('email'), wat: tekst, foto: foto?.id }),
      keepalive: true,
    }).catch(() => {})
    try {
      const r = await fetch('https://formsubmit.co/ajax/' + MAIL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ _subject: onderwerp, _template: 'box', _captcha: 'false', name: waarde('naam'), email: waarde('email'), budget: waarde('budget'), message: tekst }),
      })
      const uit = await r.json().catch(() => null)
      if (!r.ok || String(uit?.success) !== 'true') throw 0
      klaar()
    } catch {
      const mail = `mailto:${MAIL}?subject=${encodeURIComponent(onderwerp)}&body=${encodeURIComponent(tekst)}`
      melding(T('Verzenden lukte niet'), T('Verstuur je bericht per e-mail, de tekst staat al klaar. Of mail zelf naar {}.').replace('{}', MAIL), mail, T('Open de e-mail'))
    }
  })
}
