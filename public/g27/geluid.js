// Tuingeluid op elke pagina. Staat uit tot je erop klikt; dan pas laadt het. Daarna speelt het door naar de volgende
// pagina, tot je het uitzet: die komt in een kader over deze heen (zie ga in basis.js) en het geluid blijft hier. Op de voorpagina: vogels vooraan, en hoe verder de tuin in, hoe dichter bij het water.
// Opnames: BigSoundBank (Joseph Sardin), CC0, nummers 2749 en 0996.
{
  const LANG = { vogels: 24, water: 22 }, knoppen = [...document.querySelectorAll('[data-geluid]')]
  const staat = () => sessionStorage.getItem('geluid') === '1'
  let c, hoofd, vogels, water, s = 4.6, eigen = 4.6

  function lusje(naam) {
    const kraan = c.createGain(), lang = LANG[naam]
    kraan.gain.value = 0
    kraan.connect(hoofd)
    fetch('/g27/geluid/' + naam + '.mp3').then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(buffer => {
      const bron = c.createBufferSource()
      Object.assign(bron, { buffer, loop: true, loopStart: .2, loopEnd: .2 + lang })
      bron.connect(kraan)
      // verder waar de vorige pagina gebleven was
      bron.start(0, .2 + (Date.now() - sessionStorage.getItem('geluid-begin')) / 1000 % lang)
    }).catch(() => {})
    return kraan
  }
  function meng() {
    if (!c) return
    // voorbij de opening en op de andere pagina's zacht op de achtergrond
    const weg = 1 - .45 * klem(s - 3.6), zet = (k, v) => k.gain.setTargetAtTime(v * weg, c.currentTime, .3)
    zet(vogels, mix(.9, .55, klem(s / 3)))
    zet(water, mix(.15, .8, klem(s / 3)))
  }
  // Hoor je het ook echt? Na herladen houdt de browser het geluid tegen tot je iets aantikt: de knop staat dan uit.
  const klinkt = () => staat() && c?.state === 'running'
  function toon() {
    const aan = KADER ? !!parent.geluid?.klinkt() : klinkt()
    document.documentElement.classList.toggle('klinkt', aan)
    for (const k of knoppen) k.setAttribute('aria-pressed', aan)
  }
  const meld = () => { toon(); raam?.contentWindow.dispatchEvent(new Event('geluid')) }
  function speel() {
    if (KADER) { parent.geluid?.speel(); return toon() }
    const aan = staat()
    // iPhone: speel als muziek, anders zwijgt het zodra het schuifje aan de zijkant op stil staat
    if (navigator.audioSession) navigator.audioSession.type = aan ? 'playback' : 'auto'
    if (aan && !c) {
      c = new AudioContext()
      c.onstatechange = meld
      hoofd = c.createGain()
      hoofd.gain.value = 0
      hoofd.connect(c.destination)
      vogels = lusje('vogels')
      water = lusje('water')
      meng()
    }
    if (c && aan) c.resume()
    if (c) hoofd.gain.setTargetAtTime(aan ? 1 : 0, c.currentTime, .4)
    meld()
  }
  for (const k of knoppen) k.addEventListener('click', () => {
    const aan = !(KADER ? parent.geluid?.klinkt() : klinkt())
    if (aan && !staat()) sessionStorage.setItem('geluid-begin', Date.now())
    sessionStorage.setItem('geluid', aan ? '1' : '0')
    speel()
  })
  addEventListener('geluid', toon)
  // Tegengehouden of onderbroken (telefoontje, andere app)? De eerste tik of toets zet het weer aan.
  for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, ev => {
    if (staat() && !ev.target.closest?.('[data-geluid]') && !(KADER ? parent.geluid?.klinkt() : klinkt())) speel()
  })
  document.addEventListener('visibilitychange', () => c && (document.hidden ? c.suspend() : staat() && c.resume()))
  addEventListener('pageshow', e => { if (e.persisted) { plek(eigen); speel() } })
  // De opening van de voorpagina geeft door hoe ver je bent
  const plek = nu => { if (Math.abs(nu - s) > .02) { s = nu; meng() } }
  addEventListener('tuinplek', e => { eigen = e.detail; KADER ? parent.geluid?.plek(eigen) : plek(eigen) })
  if (KADER) parent.geluid?.plek(document.body.dataset.pagina === 'home' ? 0 : 4.6)
  else window.geluid = { speel, plek, klinkt }
  speel()
}
