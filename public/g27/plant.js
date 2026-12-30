// Klimplant op een robiniapaal: twee foto's (stam en plant) en een groeikaart, gemaakt met bron/groei.py.
// De scroll bepaalt hoe ver de plant is; de kaart bepaalt welk blad wanneer opengaat. De foto zelf beweegt niet.
// Geeft teken(scroll, schermhoogte) terug.
function maakPlant(cv, sectie) {
  const B = 672, HB = 4096, STAM = 336 // maat van de foto's en het midden van de stam daarin
  const tekst = sectie.querySelector('.k'), gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true })
  const beelden = ['/g27/img/stam.webp', '/g27/img/rank.webp', '/g27/img/groei.png'].map(src => Object.assign(new Image(), { src }))
  let L = 0, S = 1, klaar = -1, plek, breedte = innerWidth, laatst

  if (!gl) { cv.hidden = true; return () => {} }
  const V = 'attribute vec2 p;uniform vec4 v;varying vec2 u;varying float y;void main(){y=mix(v.x,v.y,p.y);u=vec2(p.x,mix(p.y,1.-p.y,v.z));gl_Position=vec4(p.x*2.-1.,1.-y*2.,0,1);}'
  // tot, top en maat in pixels van de foto. Rood: aanhechting hoger of lager, groen: afstand langs steel en blad.
  const F = 'precision highp float;varying vec2 u;uniform sampler2D s,r,k;uniform float tot,om;void main(){vec2 g=texture2D(k,u).rg*510.;float y=u.y*4096.;' +
    'float t=mix(y+g.r-256.,4096.-y-(g.r-256.),om)+g.g;float a=smoothstep(0.,34.,tot-t);vec4 h=texture2D(s,u),q=texture2D(r,u)*a;gl_FragColor=q+h*(1.-q.a);}'
  let prog
  const maak = () => {
    prog = gl.createProgram()
    for (const [soort, code] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) {
      const s = gl.createShader(soort)
      gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(prog, s)
    }
    gl.linkProgram(prog); gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
    const p = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
    beelden.forEach((b, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i < 2)
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, i < 2 ? gl.BROWSER_DEFAULT_WEBGL : gl.NONE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b)
      for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, w)
      gl.uniform1i(gl.getUniformLocation(prog, 'srk'[i]), i)
    })
    // Op de telefoon staat de stam klein: kleinere kopieën houden hem scherp in plaats van korrelig.
    const extra = gl.getExtension('EXT_texture_filter_anisotropic')
    if (extra) for (const i of [0, 1]) { gl.activeTexture(gl.TEXTURE0 + i); gl.texParameterf(gl.TEXTURE_2D, extra.TEXTURE_MAX_ANISOTROPY_EXT, 4) }
    plek = { v: gl.getUniformLocation(prog, 'v'), tot: gl.getUniformLocation(prog, 'tot'), om: gl.getUniformLocation(prog, 'om') }
  }

  function meet() {
    const tel = innerWidth < 768
    L = sectie.offsetHeight
    const links = tel ? 0 : innerWidth * .075 + parseFloat(getComputedStyle(tekst.parentElement).paddingLeft) - 20
    const W = Math.floor(Math.min(B * .62, tekst.offsetLeft - links - 10))
    S = W / B
    const dpr = Math.min(2, devicePixelRatio || 1, 4096 / L)
    cv.style.cssText = `left:${links}px;top:0;width:${W}px;height:${L}px`
    cv.width = W * dpr
    cv.height = L * dpr
    klaar = -1
  }

  function teken(tot) {
    gl.viewport(0, 0, cv.width, cv.height)
    // Alleen de strook waar net iets groeit opnieuw tekenen; de rest staat er al
    const px = cv.height / L, b = Math.max(0, (Math.min(tot, klaar) - 810 * S) * px | 0), e = Math.min(cv.height, Math.ceil((Math.max(tot, klaar) + 270 * S) * px))
    if (klaar < 0) gl.disable(gl.SCISSOR_TEST)
    else { if (e <= b) return; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, cv.height - e, cv.width, e - b) }
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    // Is het deel langer dan de foto, dan volgt dezelfde stam gespiegeld: zo loopt hij zonder naad door.
    for (let i = 0; i * HB * S < L; i++) {
      gl.uniform4f(plek.v, i * HB * S / L, (i + 1) * HB * S / L, i % 2, 0)
      gl.uniform1f(plek.om, i % 2)
      gl.uniform1f(plek.tot, tot / S - i * HB)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
  }

  const opnieuw = () => { meet(); dispatchEvent(new Event('scroll')); if (laatst) toon(...laatst) }
  // t: hoe ver het deel naar binnen is geschoven. De paal komt kaal binnen en groeit daarna dicht.
  function toon(y, H, t = 1) {
    laatst = [y, H, t]
    if (!plek) return
    const tot = RUST ? L + 500 : klem(H * (.05 + .75 * t) - cv.getBoundingClientRect().top, 0, L + 500)
    if (klaar >= 0 && Math.abs(tot - klaar) < .5) return
    teken(tot)
    klaar = tot
  }

  Promise.all(beelden.map(b => b.decode())).then(() => { maak(); opnieuw() })
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); plek = null })
  cv.addEventListener('webglcontextrestored', () => { maak(); opnieuw() })
  addEventListener('resize', () => { if (innerWidth !== breedte) { breedte = innerWidth; opnieuw() } })
  addEventListener('load', opnieuw)
  document.fonts.ready.then(opnieuw)
  meet()
  return toon
}
