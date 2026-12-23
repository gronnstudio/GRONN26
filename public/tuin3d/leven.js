// alles wat leeft en beweegt: blaadjes, lucht, vissen, vlinders, bijen, vogels, bloesem, spetters en vuurvliegjes
import * as THREE from "three"
const TAU = Math.PI * 2, { sin, cos, atan2, floor, min, max, abs } = Math
const los = (i) => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - floor(x) }   // vast toeval per nummer

/* ---------- blaadjes: getekend, niet gedownload ---------- */
export function bladeren() {
  const M = 256, c = document.createElement("canvas"); c.width = c.height = M; const x = c.getContext("2d", { willReadFrequently: true })
  const grijs = (g) => { const k = Math.round(min(255, g)); return `rgb(${k},${k},${k})` }
  const vorm = (l, b) => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(b, -l * 0.25, b * 0.8, -l * 0.75, 0, -l); x.bezierCurveTo(-b * 0.8, -l * 0.75, -b, -l * 0.25, 0, 0); x.fill() }
  const blad = (px, py, hoek, l, b, g) => {
    x.save(); x.translate(px, py); x.rotate(hoek); x.fillStyle = grijs(g); vorm(l, b)
    x.fillStyle = "rgba(0,0,0,.11)"; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(b, -l * 0.25, b * 0.8, -l * 0.75, 0, -l); x.fill()
    x.strokeStyle = grijs(g + 30); x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -l * 0.92); x.stroke(); x.restore()
  }
  const stip = (px, py, r, kleur) => { x.fillStyle = kleur; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill() }
  const tekens = [
    () => { x.fillStyle = "#fff"; x.fillRect(0, 0, M, M) },
    // 1 takje met brede bladeren
    () => { x.strokeStyle = grijs(150); x.lineWidth = 4; x.beginPath(); x.moveTo(128, 254); x.quadraticCurveTo(120, 130, 130, 30); x.stroke()
      for (let i = 0; i < 9; i++) blad(126, 235 - i * 23, (i % 2 ? 1 : -1) * (1.15 - i * 0.07), 112 - i * 5, 27 - i, 196 + (i * 37) % 50); blad(130, 90, 0.05, 86, 21, 246) },
    // 2 fijn takje
    () => { x.strokeStyle = grijs(150); x.lineWidth = 3
      for (let s = -1; s < 2; s++) { x.beginPath(); x.moveTo(128, 254); x.quadraticCurveTo(128 + s * 30, 150, 128 + s * 84, 30 + abs(s) * 26); x.stroke()
        for (let i = 0; i < 12; i++) { const t = 0.16 + i * 0.075; blad(128 + s * 84 * t * t * 0.75 + s * 15 * t, 254 - t * (224 - abs(s) * 26), s * 0.35 + (i % 2 ? 1 : -1) * 0.95, 48 - i, 12, 190 + (i * 31 + s * 20 + 60) % 60) } } },
    // 3 pol gras
    () => { for (let i = 0; i < 26; i++) { const px = 26 + i / 25 * 204, h = 120 + los(i) * 128, l = (los(i + 40) - 0.5) * 80, b = 5 + los(i + 80) * 5; x.fillStyle = grijs(180 + los(i + 9) * 72)
      x.beginPath(); x.moveTo(px - b, 256); x.quadraticCurveTo(px - b * 0.5 + l * 0.2, 256 - h * 0.6, px + l, 256 - h); x.quadraticCurveTo(px + b + l * 0.2, 256 - h * 0.6, px + b, 256); x.fill() } },
    // 4 bloemblaadje
    () => { x.fillStyle = grijs(246); x.beginPath(); x.moveTo(128, 250); x.bezierCurveTo(250, 210, 226, 30, 150, 14); x.quadraticCurveTo(128, 34, 106, 14); x.bezierCurveTo(30, 30, 6, 210, 128, 250); x.fill()
      x.strokeStyle = "rgba(90,90,90,.25)"; x.lineWidth = 5; for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(128, 236); x.quadraticCurveTo(128 + k * 46, 140, 128 + k * 44, 50); x.stroke() } },
    // 5 hortensiabloempjes
    () => { for (let i = 0; i < 34; i++) { const d = Math.sqrt((i + 0.5) / 34) * 104, g = i * 2.4, px = 128 + cos(g) * d, py = 128 + sin(g) * d, f = los(i) * 2, gr = 205 + los(i + 5) * 50
      for (let k = 0; k < 4; k++) { const h = f + k * TAU / 4; x.fillStyle = grijs(gr - (k % 2) * 12); x.beginPath(); x.ellipse(px + cos(h) * 10, py + sin(h) * 10, 11.5, 9, h, 0, TAU); x.fill() } stip(px, py, 3, "rgb(196,206,130)") } },
    // 6 roos
    () => { for (let l = 5; l >= 0; l--) for (let k = 0; k < 7; k++) { const h = k / 7 * TAU + l * 0.62, d = l * 13, r = 24 + l * 5; x.fillStyle = grijs(176 + ((5 - l) * 9 + k * 13) % 44 + l * 6); x.beginPath(); x.ellipse(128 + cos(h) * d, 128 + sin(h) * d, r * 0.72, r, h, 0, TAU); x.fill(); x.strokeStyle = "rgba(110,80,80,.22)"; x.lineWidth = 2; x.stroke() } stip(128, 128, 14, "rgb(214,170,150)") },
    // 7 boomtakje
    () => { x.strokeStyle = grijs(130); x.lineWidth = 4; x.beginPath(); x.moveTo(128, 254); x.quadraticCurveTo(140, 140, 122, 60); x.stroke()
      for (const [a, b, h, l] of [[130, 220, -1.2, 92], [132, 206, 1.1, 96], [134, 170, -0.95, 98], [134, 150, 0.95, 94], [130, 116, -0.7, 88], [128, 100, 0.75, 84], [122, 84, 0, 76], [130, 236, 0.35, 70]]) blad(a, b, h, l, 30, 192 + los(a + b) * 58) },
    // 8 madeliefje
    () => { for (let k = 0; k < 15; k++) { const h = k / 15 * TAU; x.fillStyle = grijs(236 + (k % 3) * 8); x.beginPath(); x.ellipse(128 + cos(h) * 72, 128 + sin(h) * 72, 46, 15, h, 0, TAU); x.fill() } stip(128, 128, 36, "rgb(246,196,52)") },
  ]
  tekens.push(() => { x.fillStyle = grijs(214); x.beginPath(); x.moveTo(128, 256); x.bezierCurveTo(250, 200, 232, 80, 128, 0); x.bezierCurveTo(24, 80, 6, 200, 128, 256); x.fill(); x.globalCompositeOperation = "source-atop"; x.lineWidth = 2; for (let i = 0; i < 22; i++) for (const k of [-1, 1]) { x.strokeStyle = i % 2 ? "rgba(255,255,255,.35)" : "rgba(60,70,50,.22)"; x.beginPath(); x.moveTo(128, 262 - i * 11); x.quadraticCurveTo(128 + k * 60, 220 - i * 12, 128 + k * 124, 150 - i * 13); x.stroke() } x.strokeStyle = grijs(250); x.lineWidth = 6; x.beginPath(); x.moveTo(128, 256); x.lineTo(128, 6); x.stroke(); x.globalCompositeOperation = "source-over" })   // 9 bloemrietblad
  const d = new Uint8Array(M * M * 4 * tekens.length)
  tekens.forEach((f, i) => { x.clearRect(0, 0, M, M); f(); const b = x.getImageData(0, 0, M, M).data; for (let k = 0; k < b.length; k += 4) if (b[k + 3] < 8) b[k] = b[k + 1] = b[k + 2] = 186; d.set(b, i * M * M * 4) })
  const t = new THREE.DataArrayTexture(d, M, M, tekens.length); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true
  return t
}

export function maakLeven({ s, cam, U, MASKER, klein, oever, VIJVER, WATER, PLANTEN, hoogte, r }) {
  const groep = new THREE.Group(); s.add(groep)

  // lucht: papier aan de horizon, zacht blauw met trage wolken als de tuin bloeit, sterren in de avond
  const lucht = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: "varying vec3 vR;void main(){vR=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}",
    fragmentShader: `varying vec3 vR;uniform vec3 uLucht;uniform float uKleur,uAvond,uDim,uTijd;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
      void main(){vec3 r=normalize(vR);float hg=max(r.y,0.);float o=smoothstep(.02,.62,r.y),a=smoothstep(.35,1.,uKleur);vec3 k=uLucht;
      vec3 blauw=mix(vec3(.80,.86,.89),vec3(.40,.60,.76),o);vec2 q=r.xz/(hg+.22)*1.5+uTijd*.012;float w=n(q)*.5+n(q*2.1+3.)*.27+n(q*4.3)*.15+n(q*8.7)*.08;blauw=mix(blauw,vec3(.93,.94,.94),smoothstep(.45,.72,w)*.85);
      k=mix(k,blauw*(1.-.9*uDim),a*(1.-uAvond)*smoothstep(-.02,.2,r.y));
      k=mix(k,vec3(.0045,.0065,.0115)*(1.-.9*uDim),uAvond*smoothstep(.02,.3,r.y));vec2 g=r.xz/(hg+.35)*38.;float st=step(.982,h(floor(g)))*(1.-smoothstep(0.,.32,length(fract(g)-.5)));k+=vec3(.9,.88,.8)*st*uAvond*smoothstep(.05,.2,r.y)*(.55+.45*sin(uTijd*1.7+h(floor(g))*90.));
      k+=vec3(.014,.007,.004)*uAvond*(1.-smoothstep(0.,.2,abs(r.y)));
      gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
      }` })); lucht.frustumCulled = false; lucht.renderOrder = -10; s.add(lucht)

  // vissen, vlak onder het wateroppervlak
  const vg = [], vu = [], S = 12, br = (t) => (t < 0.72 ? Math.pow(max(0, sin(Math.PI * min(1, t / 0.76 + 0.03))), 0.7) * 0.13 + 0.012 : 0.02 + (t - 0.72) * 0.42)
  for (let i = 0; i < S; i++) { const a = i / S, b = (i + 1) / S; for (const [t, z] of [[a, -1], [b, -1], [b, 1], [a, -1], [b, 1], [a, 1]]) { vg.push(0.5 - t, 0, z * br(t)); vu.push(t, z) } }
  const vis = new THREE.BufferGeometry(); vis.setAttribute("position", new THREE.Float32BufferAttribute(vg, 3)); vis.setAttribute("uv", new THREE.Float32BufferAttribute(vu, 2))
  const VISSEN = [["#f0691e", "#fff3e2"], ["#f7efe2", "#e2521a"], ["#e85a14", "#f58a3c"], ["#f4b13a", "#fff0c8"], ["#f7efe2", "#2e2a28"], ["#ee6a22", "#f7efe2"], ["#34302d", "#e2521a"]].map(([a, b], i) => {
    const m = new THREE.Mesh(vis, new THREE.ShaderMaterial({ uniforms: { ...U, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uF: { value: i * 1.7 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: "varying vec2 vU;varying vec3 vW;uniform float uTijd,uF;void main(){vU=uv;vec3 p=position;p.z+=sin(uTijd*4.6+uF-uv.x*4.4)*.075*uv.x*uv.x;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
      fragmentShader: `varying vec2 vU;varying vec3 vW;uniform vec3 uA,uB;uniform float uF;${MASKER}
        void main(){float r=abs(vU.y);float v=smoothstep(-.1,.25,sin(vU.x*9.+uF*3.)+sin(vU.y*2.6+uF*5.+vU.x*5.)*.7);vec3 k=mix(uA,uB,v)*(1.-.35*r*r);
        k=mix(k*vec3(.62,.72,.62),vec3(.10,.16,.12),.3)*mix(1.,.16,uAvond)*(1.-.9*uDim);gl_FragColor=vec4(k,kleurRand(vW)*(.86-.35*smoothstep(.7,1.,vU.x))*(1.-smoothstep(.82,1.,r)));
        #include <colorspace_fragment>
        }` })); m.renderOrder = 1; m.frustumCulled = false; m.scale.setScalar(0.4 + 0.2 * los(i + 3)); groep.add(m)
    const baan = (t) => { const h = i * 0.9 + t * (0.1 + 0.035 * los(i)) * (i % 3 ? 1 : -1) + 0.35 * sin(t * 0.21 + i), q = (0.3 + 0.36 * los(i + 11) + 0.1 * sin(t * 0.17 + i * 2)) * oever(h); return [VIJVER[0] + cos(h) * q, VIJVER[1] + sin(h) * q] }
    return { m, baan, x: 0, z: 0 }
  })

  // vlinders en vogels: twee vleugels per dier
  const vt = document.createElement("canvas"); vt.width = vt.height = 128
  { const x = vt.getContext("2d"); x.fillStyle = "#fff"; x.beginPath(); x.moveTo(0, 62); x.bezierCurveTo(30, 0, 118, -6, 122, 26); x.bezierCurveTo(124, 54, 74, 62, 52, 66); x.bezierCurveTo(92, 72, 96, 112, 66, 122); x.bezierCurveTo(34, 128, 10, 96, 0, 74); x.fill()
    x.globalCompositeOperation = "source-atop"; x.strokeStyle = "rgba(40,28,20,.75)"; x.lineWidth = 9; x.beginPath(); x.moveTo(20, 18); x.bezierCurveTo(70, -4, 124, 2, 122, 28); x.stroke(); x.fillStyle = "rgba(40,28,20,.65)"; x.beginPath(); x.arc(88, 32, 7, 0, TAU); x.arc(62, 100, 5, 0, TAU); x.fill() }
  const kaart = new THREE.CanvasTexture(vt); kaart.colorSpace = THREE.SRGBColorSpace
  const vleugel = new THREE.PlaneGeometry(1, 1); vleugel.rotateX(-Math.PI / 2); vleugel.translate(0.5, 0, 0)
  const NV = klein ? 9 : 14, vlinder = new THREE.InstancedMesh(vleugel, new THREE.MeshBasicMaterial({ map: kaart, alphaTest: 0.4, side: THREE.DoubleSide }), NV * 2); vlinder.frustumCulled = false; groep.add(vlinder)
  const bloei = PLANTEN.filter((p) => ["lavendel", "zonnehoed", "rudbeckia", "kattenstaart", "vingerhoed", "roos"].includes(p.soort)), stuk = (i) => bloei[floor(los(i) * bloei.length)]
  for (let i = 0; i < NV; i++) for (const k of [0, 1]) vlinder.setColorAt(i * 2 + k, new THREE.Color(["#fbf6e8", "#f6a13c", "#f3dc6a", "#8fb4dc", "#e4672c"][i % 5]))
  const vb = new THREE.BufferGeometry(); vb.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.12, 0, 0, 0.16, 0.55, 0, 0.02, 0, 0, -0.12, 0.55, 0, 0.02, 0.5, 0, -0.16, 0.5, 0, -0.16, 0.55, 0, 0.02, 1, 0, 0.12], 3))
  const NG = 7, vogel = new THREE.InstancedMesh(vb, new THREE.MeshBasicMaterial({ color: "#3a3835", side: THREE.DoubleSide }), NG * 2); vogel.frustumCulled = false; groep.add(vogel)
  // bijen: een geelbruin en een donker bolletje
  const NB = klein ? 14 : 26, bij = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: "#ffffff" }), NB * 2); bij.frustumCulled = false; groep.add(bij)
  for (let i = 0; i < NB; i++) { bij.setColorAt(i * 2, new THREE.Color("#8a5a14")); bij.setColorAt(i * 2 + 1, new THREE.Color("#2a2018")) }

  // deeltjes: 0 bloesem, 1 vuurvliegje, 2 spetters bij de waterval
  const pp = [], pa = [], strooi = (soort, n) => { for (let i = 0; i < n; i++) { const j = i + soort * 500, g = los(j) * TAU, a = Math.sqrt(los(j + 77)) * 10.5; pp.push(cos(g) * a, los(j + 191), sin(g) * a); pa.push(soort, los(j + 13), los(j + 29), los(j + 53)) } }
  strooi(0, klein ? 70 : 150); strooi(1, klein ? 40 : 80); strooi(2, klein ? 50 : 110)
  const pg = new THREE.BufferGeometry(), uSchaal = { value: 800 }; pg.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute("aS", new THREE.Float32BufferAttribute(pa, 4))
  const stof = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: { ...U, uSchaal }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aS;uniform float uTijd,uSchaal,uKleur,uWit,uAvond,uDim,uVal,uGeen;varying vec4 vK;varying float vS,vR;
      void main(){vec3 p=position;float g=.02,a=0.;vec3 k=vec3(1.);vS=aS.x;vR=uTijd*(1.+aS.y*2.)+aS.z*6.;
      if(aS.x<.5){float h=mod(position.y*3.6-uTijd*(.13+.1*aS.y),3.6);p.y=h+.1;p.x+=sin(uTijd*.7+aS.z*6.)*.35+uTijd*.12;p.z+=cos(uTijd*.55+aS.w*6.)*.3;p.x=mod(p.x+10.5,21.)-10.5;g=.026+.014*aS.y;k=mix(vec3(.96,.92,.86),vec3(.93,.66,.64),step(.55,aS.w));a=.95*uKleur*(1.-uAvond)*(1.-uDim)*smoothstep(0.,.3,h)*(1.-smoothstep(3.,3.6,h));}
      else if(aS.x<1.5){p.y=.35+position.y*1.3+sin(uTijd*.6+aS.y*6.)*.25;p.x+=sin(uTijd*.35+aS.z*6.)*.9;p.z+=cos(uTijd*.3+aS.w*6.)*.9;g=.07;k=vec3(1.,.80,.30);a=uAvond*(1.-uDim)*pow(max(.0001,sin(uTijd*(.7+aS.y*.8)+aS.z*6.3)),3.);}
      else{float l=fract(uTijd*(1.1+aS.y*.7)+aS.z);float zij=(aS.w-.5)*1.1;p=vec3(3.36+zij*.7071,-.14,-3.36+zij*.7071)+vec3(-.7071,0.,.7071)*(l*.42*aS.y+.02)+vec3(aS.z-.5,0.,aS.w-.5)*l*.3;p.y+=l*(.75+.5*aS.z)-l*l*1.25;g=.013+.012*aS.z;k=vec3(.95);a=.7*uVal*step(uGeen,.02)*step(.6,uWit)*(1.-l)*mix(1.,.35,uAvond)*(1.-.9*uDim);}
      vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float px=g*uSchaal/max(.3,-m.z);gl_PointSize=clamp(px,1.5,60.);vK=vec4(k,a*min(1.,px/1.5)*smoothstep(.25,.7,-m.z));}`,
    fragmentShader: `varying vec4 vK;varying float vS,vR;void main(){vec2 p=gl_PointCoord*2.-1.;float a;
      if(vS<.5){float c=cos(vR),s=sin(vR);p=mat2(c,-s,s,c)*p;p.y/=.35+.4*abs(sin(vR*.8));a=1.-smoothstep(.8,1.,length(p));}
      else if(vS<1.5){float d=length(p);a=(1.-smoothstep(0.,1.,d))*.45+(1.-smoothstep(.1,.3,d));}else a=1.-smoothstep(.5,1.,length(p));
      gl_FragColor=vec4(vK.rgb,min(1.,vK.a*a));
      #include <colorspace_fragment>
      }` })); stof.frustumCulled = false; stof.renderOrder = 2; groep.add(stof)

  const o = new THREE.Object3D(), m4 = new THREE.Matrix4(), kant = new THREE.Matrix4(), spiegel = new THREE.Matrix4().makeScale(-1, 1, 1), v = new THREE.Vector3(), v2 = new THREE.Vector3()
  const zetVleugels = (mesh, i, klap, maat) => { o.scale.setScalar(maat); o.updateMatrix(); for (const k of [0, 1]) { kant.makeRotationZ(klap); if (k) kant.premultiply(spiegel); mesh.setMatrixAt(i * 2 + k, m4.multiplyMatrices(o.matrix, kant)) } }
  // een vlinder vliegt van bloem naar bloem en blijft daar even zitten
  const vlucht = (i, t, uit) => {
    const D = 5 + los(i) * 4, f = t / D + los(i + 5) * 9, n = floor(f), d = f - n, a = stuk(i * 31 + n), b = stuk(i * 31 + n + 1), w = max(0, min(1, (d - 0.35) / 0.65)), z = w * w * (3 - 2 * w), l = min(1, w * 6, (1 - w) * 6), ya = hoogte(a.x, a.z) + a.h, yb = hoogte(b.x, b.z) + b.h
    uit.set(a.x + (b.x - a.x) * z + sin(t * 2.1 + i) * 0.3 * l, ya + (yb - ya) * z + l * (0.45 + 0.18 * sin(t * 5.3 + i * 2)) + 0.03, a.z + (b.z - a.z) * z + cos(t * 1.7 + i) * 0.3 * l); return l
  }
  let vorig = 0
  return { groep,
    zet(tijd, u, H, hand) {
      const dim = U.uDim.value, uit = max(0, min(1, (u - 10.7) / 0.9)), overdag = max(0, 1 - U.uAvond.value * 1.6) * uit
      lucht.visible = u > 10; groep.visible = u > 8.5; if (!groep.visible) return
      uSchaal.value = H * r.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360))
      const dt = max(0, min(0.1, tijd - vorig)); vorig = tijd
      for (const [i, f] of VISSEN.entries()) { const { m, baan } = f; m.visible = u > 10.3 && U.uGeen.value < 0.05; const a = baan(tijd), b = baan(tijd + 0.12)
        // raakt iemand het water aan, dan komen ze in een kring kijken
        const g = i * 0.9 + tijd * 0.22, d = 0.34 + 0.07 * i, tx = (hand.x + cos(g) * d - a[0]) * hand.k * 0.92, tz = (hand.z + sin(g) * d - a[1]) * hand.k * 0.92, s = 1 - Math.exp(-dt * (0.8 + 0.12 * i)), ox = f.x, oz = f.z; f.x += (tx - f.x) * s; f.z += (tz - f.z) * s
        if (dt > 0) { b[0] += (f.x - ox) / dt * 0.12; b[1] += (f.z - oz) / dt * 0.12 } for (const p of [a, b]) { p[0] += f.x; p[1] += f.z } m.position.set(a[0], WATER + 0.006, a[1]); m.rotation.y = atan2(-(b[1] - a[1]), b[0] - a[0]) }
      vlinder.visible = bij.visible = overdag > 0.02; vogel.visible = overdag > 0.4 && dim < 0.5
      if (vlinder.visible) {
        for (let i = 0; i < NV; i++) { const l = vlucht(i, tijd, v); vlucht(i, tijd + 0.08, v2); o.position.copy(v); o.rotation.set(0, l > 0.02 ? atan2(v.x - v2.x, v.z - v2.z) : i, 0); zetVleugels(vlinder, i, l > 0.02 ? 0.25 + sin(tijd * 19 + i) : 0.95 + 0.35 * sin(tijd * 1.6 + i), (0.05 + 0.02 * los(i)) * overdag) }
        vlinder.instanceMatrix.needsUpdate = true; vlinder.material.color.setScalar(1 - 0.9 * dim)
        for (let i = 0; i < NB; i++) {
          const a = stuk(900 + i * 7 + floor(tijd / 11 + los(i))), t = tijd * (1.3 + los(i)) + i * 9; o.rotation.set(0, t * 0.7, 0)
          o.position.set(a.x + sin(t) * a.r * 0.9 + sin(t * 3.7) * 0.05, hoogte(a.x, a.z) + a.h + 0.07 + 0.07 * sin(t * 1.9), a.z + cos(t * 0.8) * a.r * 0.9); o.scale.set(0.007, 0.0065, 0.011).multiplyScalar(overdag); o.updateMatrix(); bij.setMatrixAt(i * 2, o.matrix)
          o.position.x += sin(t * 0.7) * 0.009; o.position.z += cos(t * 0.7) * 0.009; o.scale.multiplyScalar(0.72); o.updateMatrix(); bij.setMatrixAt(i * 2 + 1, o.matrix)
        }
        bij.instanceMatrix.needsUpdate = true; bij.material.color.setScalar(1 - 0.9 * dim)
      }
      if (vogel.visible) {
        const kx = -34 + ((tijd + 9) % 34) * 2
        for (let i = 0; i < NG; i++) { const q = (i % 2 ? 1 : -1) * Math.ceil(i / 2); o.position.set(kx - abs(q) * 1.1 + 0.3 * sin(tijd + i), 11.5 + 0.4 * sin(tijd * 0.6 + i), -20 + q * 1.2 + kx * 0.25); o.rotation.set(0, -Math.PI / 2 - 0.25, 0); zetVleugels(vogel, i, 0.45 * sin(tijd * 6.5 + i * 0.9), 0.55) }
        vogel.instanceMatrix.needsUpdate = true
      }
    },
  }
}
