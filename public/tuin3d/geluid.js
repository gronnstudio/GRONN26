// tuingeluid, helemaal in de browser gemaakt: potlood op papier, wind, waterval, vogels, bijen, krekels en kikkers
const { sin, cos, min, max, hypot, random, pow, PI } = Math
const tussen = (a, b) => a + (b - a) * random()
const zacht = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export function maakGeluid() {
  let c, uit, galm, meter, lagen, vorige = null, vogelOp = 0, bubbelOp = 0, krekelOp = 0, kikkerOp = 0, snel = 0
  const ruis = (roze) => { const n = c.sampleRate * 6, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let a = 0, e = 0, f = 0
    for (let i = 0; i < n; i++) { const w = random() * 2 - 1; if (roze) { a = 0.997 * a + 0.03 * w; e = 0.963 * e + 0.09 * w; f = 0.57 * f + 0.3 * w; d[i] = (a + e + f + w * 0.05) * 0.8 } else d[i] = w }
    return b }
  const laag = (bron, ...filters) => { const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = bron; s.loop = true; g.gain.value = 0; let k = s
    for (const [type, f, q] of filters) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 0.7; k.connect(b); k = b } k.connect(g).connect(p).connect(uit); s.start(0, random() * 5); return { g: g.gain, p: p.pan, f: k.frequency } }
  const naar = (param, v, t = 0.25) => param.setTargetAtTime(v, c.currentTime, t)
  function begin() {
    c = new (window.AudioContext || window.webkitAudioContext)(); uit = c.createGain(); uit.gain.value = 0; const rem = c.createDynamicsCompressor(); meter = c.createAnalyser(); meter.fftSize = 2048; uit.connect(rem).connect(meter).connect(c.destination)
    galm = c.createConvolver(); const n = c.sampleRate * 1.8, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (random() * 2 - 1) * pow(1 - i / n, 3.4) } galm.buffer = b; const gg = c.createGain(); gg.gain.value = 0.32; galm.connect(gg).connect(uit)
    const wit = ruis(false), roze = ruis(true)
    lagen = { potlood: laag(wit, ["highpass", 1500], ["bandpass", 3200, 0.8]), wind: laag(roze, ["lowpass", 420]), blad: laag(wit, ["highpass", 2600], ["lowpass", 7500]), water: laag(roze, ["highpass", 260], ["lowpass", 3400]), plons: laag(wit, ["bandpass", 1150, 0.6]) }
    // bijen: twee licht ontstemde vleugelslagen
    const bg = c.createGain(), bf = c.createBiquadFilter(), bp = c.createStereoPanner(); bg.gain.value = 0; bf.type = "lowpass"; bf.frequency.value = 900; for (const f of [196, 203]) { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(bf); o.start() } bf.connect(bg).connect(bp).connect(uit); lagen.bij = { g: bg.gain, p: bp.pan }
  }
  // een toon die van a naar b glijdt
  function toon(t, a, b, duur, sterk, pan, { type = "sine", ver = 0.7, tril = 0 } = {}) {
    const o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + duur); p.pan.value = max(-1, min(1, pan))
    if (tril) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = tril; lg.gain.value = a * 0.045; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + duur + 0.05) }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(sterk, t + min(0.02, duur * 0.25)); g.gain.setValueAtTime(sterk, t + duur * 0.6); g.gain.linearRampToValueAtTime(0, t + duur)
    o.connect(g).connect(p); p.connect(uit); if (ver) { const s = c.createGain(); s.gain.value = ver; p.connect(s).connect(galm) } o.start(t); o.stop(t + duur + 0.05)
  }
  const VOGELS = [
    (t, p, k) => { let q = t; for (let i = 0, n = 4 + (random() * 4 | 0); i < n; i++) { const f = tussen(1700, 2900), d = tussen(0.11, 0.28); toon(q, f, f * tussen(0.82, 1.2), d, 0.05 * k, p); q += d + tussen(0.02, 0.09) } for (let i = 0; i < 5; i++) { toon(q, tussen(4200, 6200), tussen(3800, 6800), 0.045, 0.018 * k, p); q += 0.06 } return q },   // merel
    (t, p, k) => { const n = 3 + (random() * 3 | 0); for (let i = 0; i < n; i++) { toon(t + i * 0.36, 4700, 4600, 0.12, 0.028 * k, p); toon(t + i * 0.36 + 0.16, 3500, 3450, 0.15, 0.03 * k, p) } return t + n * 0.36 },                                                 // koolmees
    (t, p, k) => { let q = t, f = tussen(5600, 6800); for (let i = 0; i < 13; i++) { const d = tussen(0.04, 0.12); toon(q, f, f * tussen(0.75, 1.1), d, 0.02 * k, p); f = max(2600, f * tussen(0.86, 1.06)); q += d + 0.015 } return q },                               // roodborst
    (t, p, k) => { for (let i = 0; i < 5; i++) toon(t + i * 0.42 + (i > 1 ? 0.12 : 0), 520, 470, i % 3 === 1 ? 0.36 : 0.22, 0.035 * k, p, { ver: 1.1 }); return t + 2.3 },                                                                                        // houtduif
  ]
  return {
    async aan(ja) { if (!c) { if (!ja) return; begin() } if (ja) { await c.resume(); vogelOp = c.currentTime + 0.8; naar(uit.gain, 0.9, 0.6) } else naar(uit.gain, 0, 0.15) },
    stil(ja) { if (c) ja ? c.suspend() : c.resume() },
    sterkte() { if (!c) return 0; const d = new Float32Array(2048); meter.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((a, x) => a + x * x, 0) / 2048) },
    get staat() { return c ? c.state : "uit" },
    zet({ u, dt, cam, U, punt, rustig }) {
      if (!c || c.state !== "running") return
      const nu = c.currentTime, av = U.uAvond.value, kleur = U.uKleur.value, stil = 1 - 0.55 * U.uDim.value, m = cam.matrixWorld.elements
      const kant = (x, z) => { const dx = x - cam.position.x, dz = z - cam.position.z, d = hypot(dx, dz) || 1; return max(-0.85, min(0.85, (dx * m[0] + dz * m[2]) / d)) }
      // het potlood krast alleen als de punt beweegt en het papier raakt
      if (punt && vorige && punt.y < 0.3) snel += (min(1, hypot(punt.x - vorige.x, punt.z - vorige.z) / max(0.008, dt) / 9) - snel) * 0.3; else snel *= 0.8
      vorige = punt ? { x: punt.x, z: punt.z } : null; naar(lagen.potlood.g, 0.09 * snel * (0.75 + 0.25 * sin(nu * 31)), 0.02); naar(lagen.potlood.f, 2500 + 1500 * snel, 0.05)
      // wind loopt gelijk met het buigen van de planten
      const vlaag = 0.62 + 0.38 * sin(U.uTijd.value * 0.27 + cam.position.x * 0.12), buiten = zacht(2.6, 3.8, u); naar(lagen.wind.g, buiten * (0.1 + 0.16 * vlaag) * stil * (1 - 0.45 * av), 0.4); naar(lagen.wind.f, 260 + 340 * vlaag, 0.5); naar(lagen.blad.g, 0.02 * kleur * vlaag * vlaag * stil * (1 - 0.4 * av), 0.4)
      // waterval: dichterbij is harder, en je hoort van welke kant hij komt
      const d = hypot(cam.position.x - 3.3, cam.position.y, cam.position.z + 3.3), dicht = 1 / (1 + d * d * 0.09), stroomt = zacht(0.12, 0.45, U.uWit.value) * U.uVal.value * (1 - U.uGeen.value), p = kant(3.3, -3.3); naar(lagen.water.g, 0.42 * dicht * stroomt * stil); naar(lagen.plons.g, 0.085 * dicht * stroomt * stil); naar(lagen.water.p, p * 0.7); naar(lagen.plons.p, p)
      if (stroomt > 0.5 && nu > bubbelOp) { const f = tussen(380, 1250); toon(nu + 0.02, f, f * tussen(1.25, 1.9), tussen(0.03, 0.09), 0.05 * dicht * stil, p + tussen(-0.2, 0.2), { ver: 0.15 }); bubbelOp = nu + tussen(0.03, 0.2) }
      // overdag vogels en bijen, 's avonds krekels en een kikker
      const dag = max(zacht(2.8, 4, u) * 0.4, kleur) * (1 - zacht(0.1, 0.6, av)); if (dag > 0.05 && nu > vogelOp) { const w = random(), s = w < 0.36 ? 0 : w < 0.62 ? 1 : w < 0.86 ? 2 : 3; vogelOp = VOGELS[s](nu + 0.05, tussen(-0.9, 0.9), dag * stil * tussen(0.45, 1)) + tussen(0.4, 3.2) / (0.35 + dag) }
      naar(lagen.bij.g, 0.011 * kleur * (1 - av) * stil * max(0, sin(nu * 0.31) * 0.7 + sin(nu * 0.83) * 0.5), 0.3); naar(lagen.bij.p, 0.8 * sin(nu * 0.47))
      if (av > 0.45 && nu > krekelOp) { const q = tussen(-0.9, 0.9), f = tussen(4100, 4700); for (let i = 0; i < 4; i++) toon(nu + 0.03 + i * 0.055, f, f * 1.01, 0.035, 0.013 * av, q, { ver: 0.25 }); krekelOp = nu + tussen(0.16, 0.55) }
      if (av > 0.7 && nu > kikkerOp) { const n = 2 + (random() * 3 | 0), q = kant(1, -1) + tussen(-0.2, 0.2); for (let i = 0; i < n; i++) toon(nu + 0.1 + i * 0.3, 430, 330, 0.19, 0.022, q, { type: "triangle", tril: 38, ver: 0.5 }); kikkerOp = nu + tussen(4, 9) }
    },
  }
}
