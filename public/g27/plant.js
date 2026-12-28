// Klimplant rond een robiniapaal. Alles wordt vooraf uitgerekend; de scroll bepaalt
// alleen hoe ver de plant is gegroeid. Geeft teken(scroll, schermhoogte) terug.
function maakPlant(cv, sectie) {
  const c = cv.getContext('2d'), tekst = sectie.querySelector('.k')
  const KNIP = 400, ONDER = 220 // zoveel rond de groeipunt verandert er per beeld
  let W, L, E, S, m, cx, dpr, ranken, knopen, paal, bladeren, klaar = -1, breedte = 0

  let zaad = 7
  const rnd = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647

  // Zelfde kromming als in bron/paal.py: paal.webp is 300 x 3600 en loopt rond.
  const P = 2 * Math.PI / 3600
  const bocht = t => 17 * Math.sin(P * t + .5) + 9 * Math.sin(P * 3 * t + 2) + 4 * Math.sin(P * 7 * t + 1)
  const dikte = t => 74 * (1 + .05 * Math.sin(P * 2 * t + 1) + .045 * Math.sin(P * 5 * t + .3))
  const midden = y => cx + S * bocht(y / S)
  const straal = y => S * dikte(y / S)

  // Een rank draait om de paal: de sinus is links en rechts, de cosinus voor en achter.
  const hoek = (r, y) => y / r.g + r.f + .55 * Math.sin(y / (r.g * 2.7) + r.f * 2)
  const X = (r, y) => midden(y) + straal(y) * .98 * Math.sin(hoek(r, y))
  const voor = (r, y) => Math.cos(hoek(r, y)) > -.12

  function meet() {
    const s = { height: sectie.offsetHeight }, tel = innerWidth < 768
    zaad = 7
    dpr = Math.min(2, devicePixelRatio || 1)
    const links = tel ? 0 : innerWidth * .075 + parseFloat(getComputedStyle(tekst.parentElement).paddingLeft) - 20
    const ruimte = tekst.offsetLeft - links - 10
    S = tel ? .2 : klem(innerWidth / 2400, .4, .6)
    m = tel ? .46 : Math.max(.7, S / .6)
    W = Math.floor(Math.min(420, innerWidth * .3, ruimte))
    if (tel) W = Math.floor(ruimte)
    // De paal sluit boven en onder aan op de delen ernaast.
    L = E = Math.ceil(s.height)
    cx = tel ? 41 : W * .46
    cv.style.cssText = `left:${links}px;top:0;width:${W}px;height:${L}px`
    cv.width = W * dpr
    cv.height = L * dpr
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.imageSmoothingQuality = 'high'
    zetRanken(tel ? -9 : 2, W - 2)
    if (hout.naturalWidth) zetPaal()
    klaar = -1
  }

  function zetRanken(min, max) {
    knopen = []
    ranken = [{ g: 64, f: .4, d: 4.6 }, { g: 86, f: 2.7, d: 3.4 }, { g: 73, f: 4.6, d: 2.4 }].map(r => ({ g: r.g * m + 6, f: r.f, d: r.d * m + .4 }))
    // Een blad dat buiten de ruimte valt wordt kleiner, of blijft weg.
    const zet = k => {
      const x = X(k.r, k.y) + (k.tak || 0) * k.k, z = Math.sin(k.h), nodig = Math.abs(z) * (k.s + k.l) + k.l * .31 * k.b
      const f = Math.min(1, (z > 0 ? max - x : x - min) / nodig)
      if (f < .45) return
      k.l *= f
      k.s *= f
      knopen.push(k)
    }
    ranken.forEach((r, i) => {
      for (let y = 14 + i * 23 * m; y < E; y += (34 + rnd() * 30) * m + 3) {
        const n = Math.sin(hoek(r, y)), vooraan = voor(r, y), rand = Math.abs(n) > .72
        const maat = m * (.82 + .26 * Math.sin(y / 190 + i) + .14 * Math.sin(y / 61))
        for (const k of [-1, 1]) {
          const buiten = rand && k * n > 0
          if (rnd() < (rand ? (buiten ? .04 : .45) : vooraan ? .42 : .7)) continue
          zet({
            r, y, k, voor: vooraan, t: rnd() * 46,
            l: (buiten ? 48 + rnd() * 40 : 32 + rnd() * 26) * maat,
            h: (buiten ? rnd() * .85 + .75 : rnd() * .8 + .35) * k,
            b: .55 + rnd() * .42, s: (7 + rnd() * (rand ? 20 : 9)) * m, v: vooraan ? Math.floor(rnd() * 3) : 3,
          })
        }
        // Af en toe een zijtak met kleine blaadjes
        if (rand && rnd() < .3) {
          const k = n < 0 ? -1 : 1, vrij = (k > 0 ? max - X(r, y) : X(r, y) - min) / m
          const paren = Math.min(3 + Math.floor(rnd() * 3), Math.floor((vrij - 34) / 19))
          if (paren > 1) for (let j = 1; j <= paren; j++) for (const q of [-1, 1]) zet({
            r, y, k, voor: true, t: 40 + j * 26, tak: j * 19 * m, zak: j * j * 3.2 * m, eind: j === paren && q === 1,
            l: (46 - j * 5 + rnd() * 8) * m, h: k * (1.1 + q * .75) - k * .2, b: .6 + rnd() * .35, s: 4 * m, v: Math.floor(rnd() * 3),
          })
        }
      }
    })
  }

  // Het hout staat stil, dus dat tekenen we één keer.
  function zetPaal() {
    paal = document.createElement('canvas')
    paal.width = Math.ceil(300 * S * dpr)
    paal.height = Math.ceil(E * dpr)
    const x = paal.getContext('2d')
    x.imageSmoothingQuality = 'high'
    x.scale(dpr * S, dpr * S)
    for (let y = 0; y < E / S; y += 3600) x.drawImage(hout, 0, y)
  }

  function rank(r, van, tot, vooraan, kleur) {
    if (tot <= 0) return
    c.strokeStyle = kleur
    c.lineCap = 'round'
    // De groeipunt loopt in drie stukjes dun uit.
    const top = 80 * m
    for (const [a, b, d] of [[0, tot - top, 1], [tot - top - 4, tot - top * .5, .72], [tot - top * .5 - 4, tot - top * .2, .5], [tot - top * .2 - 4, tot, .3]]) {
      let open = false
      c.lineWidth = Math.max(.8, r.d * d)
      c.beginPath()
      for (let y = Math.max(0, a, van - van % 4); y <= Math.min(b, van + 1e4); y += 4) {
        if (voor(r, y) === vooraan) {
          open ? c.lineTo(X(r, y), y) : c.moveTo(X(r, y), y)
          open = true
        } else open = false
      }
      c.stroke()
    }
  }

  function blaadje(k, tot, schaduw) {
    const g = klem((tot - k.y - k.t) / 170)
    if (!g) return
    const e = 1 - (1 - g) ** 3, x0 = X(k.r, k.y), x = x0 + (k.tak || 0) * k.k * Math.min(1, e * 1.2), y = k.y + (k.zak || 0) * e
    if (k.eind && !schaduw) {
      c.strokeStyle = '#5d6b38'
      c.lineWidth = Math.max(.9, 1.3 * m)
      c.beginPath()
      c.moveTo(x0, k.y)
      c.quadraticCurveTo(x0 + (x - x0) * .6, k.y, x, y)
      c.stroke()
    }
    const steel = k.s * e, l = k.l * e, b = l * .62 * k.b * (.55 + .45 * e)
    c.save()
    c.translate(x, y)
    c.rotate(Math.PI - k.h * (.55 + .45 * e))
    if (!schaduw) {
      c.strokeStyle = '#6c7a40'
      c.lineWidth = Math.max(.8, 1.1 * m)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(0, -steel)
      c.stroke()
    }
    c.drawImage(bladeren[schaduw ? 4 : k.v], -b / 2, -steel - l, b, l)
    c.restore()
  }

  function teken(tot) {
    // Boven en onder de groeipunt verandert niets: alleen die strook gaat opnieuw.
    const snap = y => Math.round(klem(y, 0, L) * dpr) / dpr
    const a = klaar < 0 ? 0 : snap(Math.min(klaar, tot) - KNIP), b = klaar < 0 ? L : snap(Math.max(klaar, tot) + ONDER)
    if (b <= a) return
    const t = Math.min(tot, E + 80 * m), hier = knopen.filter(k => k.y > a - 240 && k.y < b + 100), q = S * 9
    c.save()
    c.beginPath()
    c.rect(0, a, W, b - a)
    c.clip()
    c.clearRect(0, a, W, b - a)
    ranken.forEach(r => rank(r, a, t, false, '#434d2b'))
    hier.forEach(k => k.voor || blaadje(k, tot))
    const hoog = Math.min(b, E) - a
    if (hoog > 0) c.drawImage(paal, 0, a * dpr, paal.width, hoog * dpr, cx - 150 * S, a, 300 * S, hoog)
    // Schaduw van het groen, alleen waar al hout staat
    c.save()
    c.globalCompositeOperation = 'source-atop'
    c.translate(q, q * 1.3)
    c.globalAlpha = .34
    ranken.forEach(r => rank(r, a - 20, t, true, '#1c160c'))
    c.globalAlpha = .3
    hier.forEach(k => k.voor && !k.tak && blaadje(k, tot, true))
    c.restore()
    ranken.forEach(r => rank(r, a, t, true, '#66713f'))
    hier.forEach(k => k.voor && blaadje(k, tot))
    c.restore()
  }

  const blad = new Image(), hout = new Image()
  hout.src = '/g27/img/paal.webp'
  blad.src = '/g27/img/blad.png'
  Promise.all([hout.decode(), blad.decode()]).then(() => {
    // Vier tinten (de laatste donker, voor achter de paal) en een zwart blad voor de schaduw.
    // Met een kleurlaag en niet met canvas-filter, want dat kan Safari niet overal.
    bladeren = ['#0000', '#0c140619', '#fff3c01f', '#10180852', '#000'].map(laag => {
      const k = document.createElement('canvas'), x = k.getContext('2d')
      k.width = 84
      k.height = 132
      x.imageSmoothingQuality = 'high'
      x.drawImage(blad, 2, 2, 80, 128)
      x.globalCompositeOperation = 'source-atop'
      x.fillStyle = laag
      x.fillRect(0, 0, 84, 132)
      return k
    })
    zetPaal()
    klaar = -1
    dispatchEvent(new Event('scroll'))
  })

  const opnieuw = () => { meet(); dispatchEvent(new Event('scroll')) }
  addEventListener('resize', () => { if (innerWidth !== breedte) { breedte = innerWidth; opnieuw() } })
  addEventListener('load', opnieuw)
  document.fonts.ready.then(opnieuw)
  breedte = innerWidth
  meet()

  // t: hoe ver het deel naar binnen is geschoven. De paal komt kaal binnen en groeit daarna dicht.
  return (y, H, t = 1) => {
    if (!bladeren) return
    const tot = RUST ? L + 300 : klem(H * (.05 + .75 * t) - cv.getBoundingClientRect().top, 0, L + 300)
    if (klaar >= 0 && Math.abs(tot - klaar) < .5) return
    teken(tot)
    klaar = tot
  }
}
