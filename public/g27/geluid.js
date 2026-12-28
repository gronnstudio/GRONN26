// Opening: volledig scherm en tuingeluid. Geluid staat uit tot je erop klikt; dan pas laadt het.
// Vogels vooraan, en hoe verder de tuin in, hoe dichter bij het water. Voorbij de opening is het stil.
// Opnames: BigSoundBank (Joseph Sardin), CC0, nummers 2749 en 0996.
function maakGeluid(knoppen) {
  const [klank, vol] = knoppen.querySelectorAll('button')
  let c, hoofd, vogels, water, aan = false, s = 0

  function lusje(naam, lang) {
    const kraan = c.createGain()
    kraan.gain.value = 0
    kraan.connect(hoofd)
    fetch('/g27/geluid/' + naam + '.mp3').then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(buffer => {
      const bron = c.createBufferSource()
      Object.assign(bron, { buffer, loop: true, loopStart: .2, loopEnd: .2 + lang })
      bron.connect(kraan)
      bron.start(0, .2)
    }).catch(() => {})
    return kraan
  }
  function meng() {
    if (!c) return
    const weg = 1 - klem(s - 3.6), zet = (k, v) => k?.gain.setTargetAtTime(v * weg, c.currentTime, .3)
    zet(vogels, mix(.5, .3, klem(s / 3)))
    zet(water, mix(.08, .6, klem(s / 3)))
  }
  klank.addEventListener('click', () => {
    aan = !aan
    klank.setAttribute('aria-pressed', aan)
    if (!c) {
      c = new AudioContext()
      c.resume() // meteen in de klik, anders blijft de iPhone stil
      hoofd = c.createGain()
      hoofd.gain.value = 0
      hoofd.connect(c.destination)
      vogels = lusje('vogels', 24)
      water = lusje('water', 22)
      meng()
    }
    if (aan) c.resume()
    hoofd.gain.setTargetAtTime(aan ? .7 : 0, c.currentTime, .4)
  })
  document.addEventListener('visibilitychange', () => c && (document.hidden ? c.suspend() : aan && c.resume()))

  // De iPhone kan een pagina niet schermvullend maken; daar staat de knop er niet
  vol.hidden = !document.fullscreenEnabled
  vol.addEventListener('click', () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}))
  document.addEventListener('fullscreenchange', () => {
    const op = !!document.fullscreenElement
    vol.classList.toggle('op-vol', op)
    vol.querySelector('span').textContent = op ? T('Sluit volledig scherm') : T('Volledig scherm')
  })
  knoppen.hidden = false
  return { naar(p) { if (Math.abs(p - s) > .02) { s = p; meng() } } }
}
