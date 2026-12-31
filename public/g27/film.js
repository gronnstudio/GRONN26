// Openingsfilm: losse beelden die met de scroll meelopen. Op de telefoon en bij minder beweging blijft de foto staan.
function maakFilm(cv, map, aantal) {
  if (RUST || !matchMedia('(min-width:768px)').matches) return { naar() {} }
  const c = cv.getContext('2d'), blobs = [], beelden = []
  let doel = 0, nu = 0, bezig = 0, getekend = -1
  const maat = () => { const d = Math.min(1.5, devicePixelRatio || 1); cv.width = cv.offsetWidth * d; cv.height = cv.offsetHeight * d; c.imageSmoothingQuality = 'high'; getekend = -1; start() }
  // Uitgepakt is de film een gigabyte. Dus blijven de bestandjes ingepakt en pakt de browser naast de pagina om alleen de
  // beelden rond de plek uit. Elk achtste beeld blijft altijd klaarstaan, voor wie er hard doorheen scrolt.
  const VAST = 8, RUIM = 9
  let bezet = 0
  function vul() {
    const m = Math.round(nu), kant = doel < nu ? -1 : 1, wil = []
    for (let k = 0; k <= RUIM; k++) wil.push(m + k * kant, m - k * kant)
    for (let k = 0; k < aantal; k += VAST) wil.push(k)
    beelden.forEach((b, i) => { if (b?.close && i % VAST && Math.abs(i - m) > RUIM + 3) { b.close(); beelden[i] = 0 } })
    for (const i of wil) {
      if (bezet > 3) return
      if (!blobs[i] || beelden[i]) continue
      bezet++
      beelden[i] = 1
      createImageBitmap(blobs[i]).then(b => { beelden[i] = b; start() }, () => { blobs[i] = 0; beelden[i] = 0 }).then(() => { bezet--; vul() })
    }
  }
  // is een beeld nog niet uitgepakt, pak dan het dichtstbijzijnde dat er al is
  const dichtst = i => { for (let k = 0; k < aantal; k++) { if (beelden[i - k]?.close) return i - k; if (beelden[i + k]?.close) return i + k } return -1 }
  function stap() {
    bezig = 0
    nu += (doel - nu) * .14
    if (Math.abs(doel - nu) < .02) nu = doel
    const i = dichtst(Math.round(nu))
    cv.style.opacity = i < 0 ? 0 : klem(nu / 2)
    if (i >= 0 && i !== getekend) {
      const b = beelden[i], s = Math.max(cv.width / b.width, cv.height / b.height), w = b.width * s, h = b.height * s
      c.drawImage(b, (cv.width - w) / 2, (cv.height - h) / 2, w, h); getekend = i
    }
    vul()
    if (nu !== doel) start()
  }
  const start = () => { bezig || (bezig = requestAnimationFrame(stap)) }
  // eerst grof over de hele film, daarna de rest
  const volgorde = [...new Set([8, 4, 2, 1].flatMap(n => Array.from({ length: Math.ceil(aantal / n) }, (_, k) => k * n)))]
  const laad = () => { const i = volgorde.shift(); if (i !== undefined) fetch(`${map}${String(i).padStart(3, '0')}.webp`).then(r => r.ok && r.blob()).then(b => { blobs[i] = b; vul() }, () => {}).then(laad) }
  // De film is groot, dus pas ophalen zodra iemand echt gaat scrollen. Tot die tijd staat de foto er.
  const op = ['wheel', 'keydown', 'pointerdown', 'touchstart', 'scroll']
  const haal = e => { if (e?.type === 'scroll' && scrollY < 2) return; op.forEach(n => removeEventListener(n, haal)); for (let k = 0; k < 6; k++) laad() }
  if (scrollY > 1) haal(); else op.forEach(n => addEventListener(n, haal, { passive: true }))
  maat(); addEventListener('resize', maat)
  return { naar(p) { doel = p * (aantal - 1); start() } }
}
