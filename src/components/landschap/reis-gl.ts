// Tekent de 3D-reis (reis.tsx) in WebGL. Elke scène is één beeld met een dieptekaart: per pixel
// zoekt de shader het punt dat de camera daar ziet, dus wat dichtbij is beweegt sneller dan wat ver
// weg is. Zo is er een echte camerabeweging zonder video en zonder honderden losse beelden.
// In het pakket (…m.webp) zit rood = diepte, groen = water, blauw = waterval.

export type Scene = {
  /** midden van de uitsnede (0..1 van de beeldbreedte), ook het midden van het telefoonbeeld */
  midden: number
  /** het punt waar de camera naartoe vliegt */
  doel: [number, number]
  /** hoe ver hij vliegt */
  vlucht: number
  /** nummer van het beeld in /reis, of de naam van een beeld in /scroll-reis; zonder beeld de plek in de rij */
  beeld?: number | string
}
/**
 * Hoe de scène overgaat in de volgende. "vijver": vanuit het water naar buiten, voor hetzelfde
 * standpunt. "stijgt" en "zakt": de waterlijn loopt door het beeld. "zacht": de camera loopt door naar voren, het beeld gaat even uit scherpte en komt
 * scherp terug op het volgende standpunt (Nick, 22 dec 2026: "iets heel soepels"). "vult": het water
 * loopt vanuit het diepste punt (het doel van de camera) de kuil in; beide beelden zijn verder gelijk.
 */
export type Overgang = "vijver" | "stijgt" | "zakt" | "zacht" | "vult"
const SOORT: Record<Overgang, number> = { vijver: 0, stijgt: 1, zakt: 2, zacht: 3, vult: 4 }
/** de telefoonbeelden zijn dit deel van de breedte */
const TELEFOONDEEL = 0.36

const VERT = "attribute vec2 a;varying vec2 q;void main(){q=vec2(a.x,-a.y)*.5+.5;gl_Position=vec4(a,0.,1.);}"
const FRAG = `
precision highp float;
varying vec2 q;
uniform sampler2D ka,ma,kb,mb;
uniform vec4 ua,ub;   // uitsnede: links, boven, breed, hoog
uniform vec4 ca,cb;   // camera: doel x, doel y, afstand, deel van de volle breedte
uniform vec2 zij;     // zijwaartse beweging
uniform float t,mix_,soort,beeld,waas;
float ruis(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
vec2 plek(vec2 p,vec4 c,float d){float n=.22+.78*d;return c.xy+(p-c.xy)*(1.-c.z*n)+zij*vec2(1./c.w,1.)*(d-.35);}
// uit scherpte: een schijf van punten, elk uit een verkleinde kopie, dus zacht zonder blokjes
vec3 onscherp(sampler2D k,vec2 s,vec4 c){
  vec3 som=vec3(0.);float r=waas*.013,lod=waas*2.4;
  for(int i=0;i<12;i++){float f=float(i),h=f*2.39996;
    som+=texture2D(k,s+vec2(cos(h)*.5625/c.w,sin(h))*r*sqrt((f+.5)/12.),lod).rgb;}
  return som/12.;}
vec3 zie(sampler2D k,sampler2D m,vec4 u,vec4 c,out float diep){
  vec2 p=u.xy+q*u.zw;
  float d=1.,vd=1.;vec2 s=p;
  for(int i=0;i<STAPPEN;i++){
    s=plek(p,c,d);float h=texture2D(m,s).r;
    if(h>=d){
      // verfijnen, anders krijgen rechte randen trapjes
      float lo=d,hi=vd;
      for(int j=0;j<4;j++){float md=(lo+hi)*.5;if(texture2D(m,plek(p,c,md)).r>=md)lo=md;else hi=md;}
      s=plek(p,c,(lo+hi)*.5);break;}
    vd=d;d-=1./float(STAPPEN);
  }
  vec3 mm=texture2D(m,s).rgb;diep=mm.r;
  vec2 v=vec2(s.x*c.w*1.78,s.y);
  // rimpels: naar achteren toe kleiner
  float r1=ruis(v*vec2(26.,70.)+vec2(t*.5,-t*1.1)),r2=ruis(v*vec2(48.,120.)+vec2(-t*.7,-t*1.5));
  vec2 golf=vec2(r1-.5,(r2-.5)*.7)*mm.g*.0085;
  golf.x/=c.w;
  // wind: alleen wat groen is beweegt, in vlagen, en dichtbij meer dan ver weg
  vec3 gr=texture2D(k,s,2.5).rgb;
  float groen=smoothstep(.03,.16,(gr.g-max(gr.r*.96,gr.b))/(gr.g+.06))*(1.-mm.g*.7)*(1.-mm.b)*(.35+.65*mm.r);
  if(groen>.01){
    float vlaag=.35+.65*ruis(vec2(v.x*1.6-t*.45,v.y*1.2+t*.1));
    float g1=ruis(v*vec2(9.,6.)+vec2(-t*.8,t*.2))-.5,g2=ruis(v*vec2(34.,24.)+vec2(-t*1.7,t*.9))-.5;
    golf+=vec2((g1*.012+g2*.0045)/c.w,g1*.003+g2*.002)*vlaag*groen;
  }
  vec3 kl=texture2D(k,s+golf,-.6).rgb;
  kl+=mm.g*(r1*r2-.25)*.07*smoothstep(.12,.6,dot(kl,vec3(.33)));
  if(mm.b>.02){
    // twee lagen die om de beurt vallen, zodat het water zonder sprong blijft stromen
    float f1=fract(t*.9),f2=fract(t*.9+.5);
    float w=(ruis(vec2(v.x*260.,v.y*14.-t*3.))-.5)*.003/c.w;
    vec3 v1=texture2D(k,s+vec2(w,-(f1-.5)*.045),-.6).rgb,v2=texture2D(k,s+vec2(-w,-(f2-.5)*.045),-.6).rgb;
    vec3 val=mix(v1,v2,abs(f1-.5)*2.);
    val*=.86+.34*ruis(vec2(v.x*210.,v.y*22.-t*7.));
    kl=mix(kl,val,mm.b);
  }
  if(waas>.01)kl=mix(kl,onscherp(k,mix(s,plek(p,c,.4),smoothstep(0.,.5,waas)),c),smoothstep(.01,.22,waas));
  return kl;
}
void main(){
  float da,db;
  if(mix_<=0.){gl_FragColor=vec4(zie(ka,ma,ua,ca,da),1.);return;}
  vec3 a=zie(ka,ma,ua,ca,da),b=zie(kb,mb,ub,cb,db);
  float m;vec2 p=vec2(q.x*beeld,q.y);
  if(soort<.5){
    vec2 o=(ca.xy-ua.xy)/ua.zw;o.x*=beeld;
    float r=distance(p,o)+(ruis(p*5.)-.5)*.22+(ruis(p*17.)-.5)*.07;
    float ver=length(vec2(max(beeld-o.x,o.x),max(1.-o.y,o.y)))+.2;
    m=1.-smoothstep(-.16,.16,r-mix(-.2,ver+.16,mix_));
  }else if(soort<2.5){
    float op=soort<1.5?mix_:1.-mix_;
    float lijn=mix(1.12,-.12,op)+sin(p.x*5.+t*1.3)*.012+sin(p.x*11.-t*1.9)*.006+(ruis(vec2(p.x*7.,t*.6))-.5)*.03;
    float onder=smoothstep(-.004,.012,q.y-lijn);
    m=soort<1.5?onder:1.-onder;
    vec3 water=soort<1.5?b:a;
    float rand=exp(-abs(q.y-lijn-.004)*95.);
    vec3 kl=mix(a,b,m);
    kl=mix(kl,water*1.25+.10,rand*.55);
    gl_FragColor=vec4(kl,1.);return;
  }else if(soort<3.5)m=mix_;
  else{
    vec2 s=plek(ua.xy+q*ua.zw,ca,.4);
    float e=length((s-ca.xy)*vec2(ca.w,1.)/vec2(.17,.15))+(ruis(s*vec2(ca.w,1.)*22.)-.5)*.16+sin(t*1.7+s.x*40.*ca.w)*.012;
    float peil=mix(-.1,1.75,mix_);
    m=1.-smoothstep(-.05,.02,e-peil);
    // een natte rand waar het water net komt
    a*=1.-.35*smoothstep(.22,.0,e-peil)*texture2D(mb,s).g;
    b+=.10*smoothstep(.09,.0,abs(e-peil+.05))*texture2D(mb,s).g;
  }
  gl_FragColor=vec4(mix(a,b,m),1.);
}`

type Laag = { k: WebGLTexture; m: WebGLTexture }

export function maakReis(doek: HTMLCanvasElement, scenes: Scene[], overgangen: Overgang[], telefoon: boolean) {
  const opties = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" } as const
  // webgl2 alleen voor de verkleinde kopieën van de beelden (mipmaps): zonder die gaan dunne lijnen stippelen
  const gl2 = doek.getContext("webgl2", opties) as WebGL2RenderingContext | null
  const gl = gl2 ?? (doek.getContext("webgl", opties) as WebGLRenderingContext | null)
  if (!gl) return null
  const shader = (soort: number, bron: string) => {
    const s = gl.createShader(soort)!
    gl.shaderSource(s, bron)
    gl.compileShader(s)
    return s
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `#define STAPPEN ${telefoon ? 14 : 20}\n${FRAG}`))
  gl.bindAttribLocation(prog, 0, "a")
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(prog))
    return null
  }
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const u = (naam: string) => gl.getUniformLocation(prog, naam)
  const plek = { ua: u("ua"), ub: u("ub"), ca: u("ca"), cb: u("cb"), zij: u("zij"), t: u("t"), mix: u("mix_"), soort: u("soort"), beeld: u("beeld"), waas: u("waas") }
  ;["ka", "ma", "kb", "mb"].forEach((n, i) => gl.uniform1i(u(n), i))

  const lagen: (Laag | undefined)[] = scenes.map(() => undefined)
  let weg = false

  const textuur = async (src: string, klein: boolean) => {
    const b = new Image()
    b.src = src
    await b.decode() // eerst uitpakken buiten het tekenen om, anders hapert het scrollen
    if (weg) return null
    const x = gl.createTexture()!
    gl.activeTexture(gl.TEXTURE4)
    gl.bindTexture(gl.TEXTURE_2D, x)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, b)
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)
    if (klein) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, klein ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    return x
  }
  const set = telefoon ? "t" : "b"
  const laad = async (i: number) => {
    const n = scenes[i].beeld ?? i
    const basis = typeof n === "string" ? `/scroll-reis/${n}${telefoon ? "-t" : ""}` : `/reis/${set}${n}`
    const [k, m] = await Promise.all([textuur(`${basis}.webp`, !!gl2), textuur(`${basis}${typeof n === "string" ? "-m" : "m"}.webp`, false)])
    if (k && m) lagen[i] = { k, m }
  }

  const deel = telefoon ? TELEFOONDEEL : 1
  const uitsnede = (i: number): [number, number, number, number] => {
    // vullend, met een kleine marge voor de zijwaartse beweging
    const beeld = (16 / 9) * deel, scherm = doek.width / doek.height
    const s = 0.965
    const b = (scherm < beeld ? scherm / beeld : 1) * s, h = (scherm < beeld ? 1 : beeld / scherm) * s
    const midden = telefoon ? 0.5 : scenes[i].midden
    return [Math.min(1 - b, Math.max(0, midden - b / 2)), (1 - h) / 2, b, h]
  }
  const camera = (i: number, v: number): [number, number, number, number] => {
    const { midden, doel, vlucht } = scenes[i]
    const x = telefoon ? (doel[0] - midden) / deel + 0.5 : doel[0]
    return [x, doel[1], v * vlucht, deel]
  }

  return {
    laad,
    klaar: (i: number) => !!lagen[i],
    /** a = scène, m = hoe ver de overgang naar de volgende is, va/vb = hoe ver de camera in elke scène is */
    teken(a: number, m: number, va: number, vb: number, tijd: number, zij: [number, number]) {
      const la = lagen[a], lb = lagen[a + 1]
      if (!la) return
      const over = lb ? m : 0
      ;[la.k, la.m, (lb ?? la).k, (lb ?? la).m].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x) })
      const soort = overgangen[a] ?? "zacht"
      const zacht = soort === "zacht" ? over : 0
      // de camera loopt door: het oude beeld komt dichterbij terwijl het nieuwe al in beweging is
      const [l, o, br, ho] = uitsnede(a)
      const dicht = 1 - 0.2 * zacht * zacht
      const [dx, dy] = camera(a, 0)
      gl.uniform4fv(plek.ua, [dx + (l - dx) * dicht, dy + (o - dy) * dicht, br * dicht, ho * dicht])
      gl.uniform1f(plek.waas, Math.sin(Math.PI * zacht) ** 1.5)
      gl.uniform4fv(plek.ca, camera(a, va))
      const b = lb ? a + 1 : a
      gl.uniform4fv(plek.ub, uitsnede(b))
      gl.uniform4fv(plek.cb, camera(b, vb))
      gl.uniform2fv(plek.zij, zij)
      gl.uniform1f(plek.t, tijd)
      gl.uniform1f(plek.mix, over)
      gl.uniform1f(plek.soort, SOORT[soort])
      gl.uniform1f(plek.beeld, doek.width / doek.height)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    maat(b: number, h: number) {
      if (doek.width === b && doek.height === h) return
      doek.width = b
      doek.height = h
      gl.viewport(0, 0, b, h)
    },
    stop() {
      weg = true
      // geheugen meteen vrij, belangrijk op de iPhone
      for (const l of lagen) if (l) { gl.deleteTexture(l.k); gl.deleteTexture(l.m) }
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    },
  }
}
