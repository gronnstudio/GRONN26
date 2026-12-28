// Openingsfilm: losse beelden die met de scroll meelopen. Op de telefoon en bij minder beweging blijft de foto staan.
function maakFilm(cv, map, aantal) {
  if (RUST || !matchMedia('(min-width:768px)').matches) return { naar() {} }
  const c = cv.getContext('2d'), beelden = [], klaar = []
  let doel = 0, nu = 0, bezig = 0, getekend = -1
  const maat = () => { const d = Math.min(1.5, devicePixelRatio || 1); cv.width = cv.offsetWidth * d; cv.height = cv.offsetHeight * d; c.imageSmoothingQuality = 'high'; getekend = -1; start() }
  // is een beeld nog niet binnen, pak dan het dichtstbijzijnde dat er al is
  const dichtst = i => { for (let k = 0; k < aantal; k++) { if (klaar[i - k]) return i - k; if (klaar[i + k]) return i + k } return -1 }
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
    if (nu !== doel) start()
  }
  const start = () => { bezig || (bezig = requestAnimationFrame(stap)) }
  // eerst grof over de hele film, daarna de rest
  const volgorde = [...new Set([8, 4, 2, 1].flatMap(n => Array.from({ length: Math.ceil(aantal / n) }, (_, k) => k * n)))]
  const laad = () => { const i = volgorde.shift(); if (i === undefined) return; const b = beelden[i] = new Image(); b.src = `${map}${String(i).padStart(3, '0')}.webp`; b.decode().then(() => { klaar[i] = 1; start() }, () => {}).then(laad) }
  for (let k = 0; k < 6; k++) laad()
  maat(); addEventListener('resize', maat)
  return { naar(p) { doel = p * (aantal - 1); start() } }
}
