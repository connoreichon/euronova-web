// PINTURA LÍQUIDA (WebGL2) — gotas que nacen del canto del header, caen y revientan.
//
// Cómo funciona, en dos pasadas por frame:
//   1. CAMPO: cada trozo de pintura (gota, dedo, chorro…) es una cápsula que suma su
//      "grosor" en una textura. Donde se solapan, la pintura se FUNDE sola, como un
//      líquido: no hay sprites ni siluetas pegadas unas encima de otras.
//   2. LUZ: de ese grosor sale el relieve, y del relieve la luz: color, sombra del
//      canto, brillo húmedo y reflejo de ventana. Los píxeles sin pintura salen gratis.
//
// Todo va en segundos y píxeles CSS: se mueve igual a 60, 90 o 120 Hz.
// Si el móvil no da, baja la resolución sola (ver `vigilar`) antes que los fps.

const K = 1.6; // hasta dónde llega el campo de una cápsula, en radios

const VERT_CAMPO = `#version 300 es
layout(location=0) in vec4 ab;   // extremos A y B (px)
layout(location=1) in vec4 pr;   // radio A, radio B, película, frescura
layout(location=2) in vec3 tinte; // color en lineal
uniform vec2 res;
out vec2 loc; flat out float largo; flat out vec4 p; flat out vec3 col;
void main(){
  vec2 d = ab.zw - ab.xy;
  largo = length(d);
  vec2 u = largo > .001 ? d / largo : vec2(0., 1.);
  float m = max(pr.x, pr.y) * ${K.toFixed(2)};
  vec2 e = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  loc = vec2(mix(-m, largo + m, e.x), mix(-m, m, e.y));
  vec2 w = ab.xy + u * loc.x + vec2(-u.y, u.x) * loc.y;
  p = pr; col = tinte;
  gl_Position = vec4(w.x / res.x * 2. - 1., 1. - w.y / res.y * 2., 0., 1.);
}`;

const FRAG_CAMPO = `#version 300 es
precision highp float;
in vec2 loc; flat in float largo; flat in vec4 p; flat in vec3 col;
layout(location=0) out vec4 o; layout(location=1) out vec4 oc;
void main(){
  float t = largo > .001 ? clamp(loc.x / largo, 0., 1.) : 0.;
  float r = mix(p.x, p.y, t);
  float q = length(vec2(loc.x - t * largo, loc.y)) / (r * ${K.toFixed(2)});
  float w = max(0., 1. - q * q);
  w = w * w * w;
  o = vec4(w, w * r, w * p.z, w * p.w);
  oc = vec4(w * col, w); // donde se tocan dos colores, se mezclan
}`;

const VERT_LUZ = `#version 300 es
out vec2 uv;
void main(){
  vec2 e = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  uv = e;
  gl_Position = vec4(e * 2. - 1., 0., 1.);
}`;

const FRAG_LUZ = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D campo; uniform sampler2D color; uniform vec2 res;
const float K2 = ${(K * K).toFixed(4)};

float canto(float w){ return 1. - K2 * (1. - pow(w, 1. / 3.)); } // 0 en el borde, 1 en el eje

float alto(vec2 u){
  vec4 f = texture(campo, u);
  if (f.r < .002) return 0.;
  float s = max(0., canto(f.r));
  float r = f.g / f.r, pel = f.b / f.r;
  float gota = r * sqrt(s);                                   // perla redonda
  float g = 1.4 + min(r, 26.) * .17;
  float capa = g * (sqrt(1. - exp(-s * 2.4)) + .62 * log(1. + s));   // charco: canto + cúpula
  return mix(gota, capa, pel);
}

void main(){
  vec4 f = texture(campo, uv);
  if (f.r < .05) { o = vec4(0.); return; }
  float s = canto(f.r);
  float borde = fwidth(s) * .8 + .0001;
  float a = smoothstep(-borde, borde, s);
  if (a <= 0.) { o = vec4(0.); return; }

  vec2 px = .85 / res;
  float dx = alto(uv + vec2(px.x, 0.)) - alto(uv - vec2(px.x, 0.));
  float dy = alto(uv - vec2(0., px.y)) - alto(uv + vec2(0., px.y)); // +y hacia abajo
  vec3 n = normalize(vec3(-vec2(dx, dy) / 1.7, 1.));

  float humedo = f.a / f.r; // 1 = recién caída, 0 = seca (mate, pero igual de viva)

  const vec3 L = vec3(-.455, -.62, .639);
  const vec3 L2 = vec3(.60, .52, .607);
  float nl = max(dot(n, L), 0.);
  vec3 tinte = texture(color, uv).rgb / f.r;
  vec3 c = tinte * (.20 + 1.40 * nl);
  c += tinte * pow(1. - n.z, 1.5) * .35;                      // la luz se cuela en el canto fino
  c *= mix(.72, 1., smoothstep(0., .5, s));                   // canto apoyado, algo más oscuro

  vec3 h = normalize(L + vec3(0., 0., 1.));
  float nh = max(dot(n, h), 0.);
  vec2 rf = 2. * n.z * n.xy;                                  // reflejo: ventana arriba-izquierda
  vec2 v = abs(rf - vec2(-.50, -.62)) - vec2(.17, .15);
  float ventana = 1. - smoothstep(-.02, .13, max(v.x, v.y));
  float brillo = pow(nh, 150.) * 1.1 + pow(nh, 34.) * .07 + ventana * .62;
  float contra = pow(max(dot(n, L2), 0.), 8.) * .05;
  c += vec3(1., .93, .90) * (brillo * mix(.22, 1., humedo) + contra);

  c = pow(min(c, 1.), vec3(1. / 2.2));
  o = vec4(c * a, a);
}`;

const R = (a: number, b: number) => a + Math.random() * (b - a);
const entero = (a: number, b: number) => (a + Math.random() * (b - a + 1)) | 0;
const lim = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Campana tosca (media de tres tiradas): casi todo cerca de 0, poco en los extremos. */
const campana = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1;

/** De hex a lineal, que es donde se calcula la luz. */
const lineal = (hex: string): Tinte =>
  [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2)) as Tinte;

// COLORES DE LA PINTURA. Se sortea uno por gota: repetir un color lo hace más frecuente.
const COLORES = ['#dc1f26'].map(lineal);
const tono = () => COLORES[(Math.random() * COLORES.length) | 0];

type Tinte = [number, number, number];
type Colgante = { x: number; y0: number; r: number; t: number; dur: number; c: Tinte };
type Gota = { x: number; y: number; vy: number; r: number; t: number; fin: number; sat: boolean; c: Tinte };
type Dedo = { a: number; l: number; w: number; p: number; rompe: boolean };
type Mota = { x: number; y: number; vx: number; vy: number; r: number; t: number; cae: number };
type Chorro = { x: number; y: number; l: number; max: number; v: number; r: number; espera: number; fase: number; desvio: number };
type Mancha = {
  x: number; y: number; r: number; base: number; t: number; c: Tinte; scroll: number;
  moja: number; seca: number; fin: number; alarga: number;
  bultos: { x: number; y: number; r: number }[];
  dedos: Dedo[]; motas: Mota[]; chorros: Chorro[];
};

const TOPE = 1400; // piezas por frame (en la práctica, 100-300)
const CAMPOS = 12; // floats por pieza

export function arrancarPintura(cv: HTMLCanvasElement): void {
  const gl = cv.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power'
  });
  if (!gl) return; // sin WebGL2 la web se ve igual, solo que sin gotas

  const QUIETO = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- GPU
  let pCampo: WebGLProgram | null = null;
  let pLuz: WebGLProgram | null = null;
  let uRes: WebGLUniformLocation | null = null;
  let uResLuz: WebGLUniformLocation | null = null;
  let vao: WebGLVertexArrayObject | null = null;
  let vacio: WebGLVertexArrayObject | null = null;
  let buf: WebGLBuffer | null = null;
  let texs: (WebGLTexture | null)[] = [];
  let fbo: WebGLFramebuffer | null = null;
  let viva = false;

  const datos = new Float32Array(TOPE * CAMPOS);
  let n = 0;

  const programa = (v: string, f: string) => {
    const p = gl.createProgram()!;
    for (const [tipo, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
      console.warn('[pintura]', gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  };

  const montar = () => {
    // Campo en coma flotante: con 8 bits el relieve sale a escalones.
    gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('EXT_color_buffer_half_float');
    pCampo = programa(VERT_CAMPO, FRAG_CAMPO);
    pLuz = programa(VERT_LUZ, FRAG_LUZ);
    if (!pCampo || !pLuz) return false;
    uRes = gl.getUniformLocation(pCampo, 'res');
    uResLuz = gl.getUniformLocation(pLuz, 'res');
    vacio = gl.createVertexArray();
    vao = gl.createVertexArray();
    buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, datos.byteLength, gl.DYNAMIC_DRAW);
    for (const i of [0, 1, 2]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, i === 2 ? 3 : 4, gl.FLOAT, false, CAMPOS * 4, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    texs = [gl.createTexture(), gl.createTexture()]; // relieve y color
    gl.useProgram(pLuz);
    gl.uniform1i(gl.getUniformLocation(pLuz, 'campo'), 0);
    gl.uniform1i(gl.getUniformLocation(pLuz, 'color'), 1);
    fbo = gl.createFramebuffer();
    return true;
  };

  // ------------------------------------------------------------- medidas
  let W = 0;
  let H = 0;
  let CW = 0; // tamaño de la textura del campo
  let CH = 0;
  let calidad = 1; // 1 = nitidez completa; baja si el aparato no llega
  let estrecho = false;

  const medir = () => {
    W = cv.clientWidth || window.innerWidth;
    H = cv.clientHeight || window.innerHeight;
    estrecho = W < 700;
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * calidad;
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    const c = Math.min(dpr, 1.35); // el campo es suave: no necesita más
    CW = Math.max(1, Math.round(W * c));
    CH = Math.max(1, Math.round(H * c));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    texs.forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, CW, CH, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
    });
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  };

  // ---------------------------------------------------------- simulación
  const colgantes: Colgante[] = [];
  const gotas: Gota[] = [];
  const manchas: Mancha[] = [];
  const SE_VA = 1.1; // segundos que tarda en absorberse
  const G = 820; // gravedad, px/s²: cae con peso pero da tiempo a verla

  const cantoHeader = () =>
    document.getElementById('site-header')?.getBoundingClientRect().bottom ?? 0;

  // ¿Hay algo que leer o pulsar ahí? La pintura no revienta encima: estorbaría.
  const LEGIBLE = 'p,h1,h2,h3,h4,li,a,button,dt,dd,span,label,td,th,input,iframe,img,svg';
  const ocupado = (x: number, y: number, rad: number) => {
    for (const [dx, dy] of [[0, 0], [-rad, 0], [rad, 0], [0, -rad], [0, rad], [0, rad * 1.8], [0, rad * 2.5]]) {
      if (document.elementFromPoint(x + dx, y + dy)?.closest(LEGIBLE)) return true;
    }
    return false;
  };
  /** Altura libre para reventar en esa vertical; si no hay, la gota pasa de largo. */
  const dondeCae = (x: number, r: number, desde: number) => {
    for (let i = 0; i < 10; i++) {
      const y = R(desde, Math.min(H, window.innerHeight) * 0.92);
      const pegada = manchas.some((m) => Math.hypot(m.x - x, m.y - y) < m.base * 5);
      if (!pegada && !ocupado(x, y, r * 3.4)) return y;
    }
    return H + 80;
  };

  let ultimaX = -1;
  const nacer = () => {
    // En pantallas anchas, más a los lados que encima del texto.
    const margen = Math.max(70, (W - 1184) / 2 + 50);
    let x = 0;
    for (let i = 0; i < 6; i++) {
      x = !estrecho && Math.random() < 0.6
        ? Math.random() < 0.5 ? R(24, margen) : R(W - margen, W - 24)
        : R(22, W - 22);
      if (ultimaX < 0 || Math.abs(x - ultimaX) > W * 0.18) break;
    }
    ultimaX = x;
    colgantes.push({
      x,
      c: tono(),
      y0: cantoHeader() - 2,
      r: estrecho ? R(4.2, 7) : R(5.2, 9.5),
      t: 0,
      dur: R(1.1, 1.9)
    });
  };

  const reventar = (x: number, y: number, r: number, c: Tinte = tono()) => {
    const base = r * R(2.3, 3.1);
    const alarga = R(1.05, 1.28); // cae rozando la pared: la mancha se estira hacia abajo
    const bultos = [{ x: 0, y: 0, r: base * 0.74 }];
    for (let i = entero(5, 8); i > 0; i--) {
      const a = R(0, Math.PI * 2);
      const q = R(0.34, 0.72);
      bultos.push({
        x: Math.cos(a) * base * q,
        y: Math.sin(a) * base * q * alarga + base * 0.1,
        r: base * R(0.2, 0.46)
      });
    }
    // Corona: lóbulos redondeados y desiguales, con algún dedo largo que se escapa.
    // Repartidos al azar (no en abanico): a espacios iguales parecía un erizo.
    const dedos: Dedo[] = [];
    for (let i = entero(10, 15); i > 0; i--) {
      const a = Math.random() < 0.4 ? Math.PI / 2 + campana() * 1.5 : R(0, Math.PI * 2);
      const baja = Math.max(0, Math.sin(a));
      const largo = Math.random() < 0.3;
      dedos.push({
        a,
        l: largo ? base * (R(1.15, 1.6) + baja * R(0, 0.55)) : base * R(0.74, 1.06),
        w: largo ? base * R(0.13, 0.22) : base * R(0.2, 0.36),
        p: largo ? r * R(0.22, 0.42) : base * R(0.1, 0.2),
        rompe: largo && Math.random() < 0.55
      });
    }
    const motas: Mota[] = [];
    for (let i = entero(16, 28); i > 0; i--) {
      const a = Math.random() < 0.55 ? Math.PI / 2 + campana() * 2.1 : R(-Math.PI, 0);
      const v = (60 + 400 * Math.pow(Math.random(), 1.6)) * (0.7 + r / 18);
      motas.push({
        x: x + Math.cos(a) * base * 0.5,
        y: y + Math.sin(a) * base * 0.5,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - R(0, 70),
        r: Math.max(0.7, r * (0.08 + 0.34 * Math.pow(Math.random(), 2.4))),
        t: 0,
        cae: R(0.1, 0.42)
      });
    }
    const chorros: Chorro[] = [];
    // Pocos, cortos y GORDOS: es pintura espesa. Finos y largos parecían sangre.
    for (let i = Math.random() < 0.6 ? entero(1, 2) : 0; i > 0; i--) {
      chorros.push({
        x: R(-0.5, 0.5) * base,
        y: base * R(0.3, 0.6) * alarga,
        l: 0,
        max: base * R(0.9, 2.3),
        v: R(16, 40),
        r: Math.max(2, r * R(0.42, 0.62)),
        espera: R(0.25, 1),
        fase: R(0, 9),
        desvio: R(-1.5, 1.5)
      });
    }
    const moja = R(3.4, 5);
    const seca = moja + R(2.2, 3.2);
    manchas.push({
      x, y, r, base, t: 0, c, scroll: window.scrollY, moja, seca,
      fin: seca + R(1, 3), alarga, bultos, dedos, motas, chorros
    });
  };

  let espera = 0.2;
  const paso = (dt: number, nacen: boolean) => {
    if (nacen) {
      espera -= dt;
      if (espera <= 0) {
        espera = estrecho ? R(0.9, 1.8) : R(0.45, 1.05);
        const tope = estrecho ? 5 : 8;
        if (manchas.length + gotas.length + colgantes.length < tope + 3) nacer();
      }
    }
    for (let i = colgantes.length - 1; i >= 0; i--) {
      const c = colgantes[i];
      c.t += dt;
      if (c.t >= c.dur) {
        const y = c.y0 + c.r * 4.6;
        const fin = Math.random() < 0.1 ? H + 80 : dondeCae(c.x, c.r, y + 120);
        gotas.push({ x: c.x, y, vy: 95, r: c.r, t: 0, fin, sat: false, c: c.c });
        // Al romperse el hilo quedan una o dos gotitas rezagadas.
        for (let j = entero(1, 2); j > 0; j--) {
          gotas.push({
            x: c.x + R(-0.6, 0.6), y: y - c.r * (1.6 + j * 0.9), vy: R(30, 70),
            r: c.r * R(0.16, 0.3), t: 0, fin: fin + R(-8, 10), sat: true, c: c.c
          });
        }
        colgantes.splice(i, 1);
      }
    }
    for (let i = gotas.length - 1; i >= 0; i--) {
      const g = gotas[i];
      g.t += dt;
      g.vy += G * dt;
      g.y += g.vy * dt;
      if (g.y >= g.fin) {
        // la rezagada no revienta: se suma a la mancha que ya hay debajo
        if (!g.sat && g.fin < H) reventar(g.x, g.fin, g.r, g.c);
        gotas.splice(i, 1);
      }
    }
    for (let i = manchas.length - 1; i >= 0; i--) {
      const m = manchas[i];
      m.t += dt;
      if (m.t > m.fin + SE_VA) {
        manchas.splice(i, 1);
        continue;
      }
      for (const p of m.motas) {
        if (p.t >= p.cae) continue;
        p.t += dt;
        const roce = Math.exp(-2.6 * dt);
        p.vx *= roce;
        p.vy = p.vy * roce + G * 0.9 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (const c of m.chorros) {
        if (m.t < c.espera || c.l >= c.max) continue;
        // baja a tirones y pierde fuerza: se va quedando sin pintura
        const queda = 1 - c.l / c.max;
        const tiron = 0.55 + 0.45 * Math.sin(m.t * 3.1 + c.fase) * Math.sin(m.t * 1.3 + c.fase * 2);
        c.l = Math.min(c.max, c.l + c.v * dt * (0.08 + queda * queda) * tiron * 1.5);
      }
    }
  };

  // ------------------------------------------------------------- dibujo
  let tinta: Tinte = COLORES[0]; // color de la pieza que se está poniendo
  const pon = (ax: number, ay: number, bx: number, by: number, ra: number, rb: number, pel: number, vida: number) => {
    if (n >= TOPE || (ra < 0.12 && rb < 0.12)) return;
    const o = n++ * CAMPOS;
    datos[o] = ax; datos[o + 1] = ay; datos[o + 2] = bx; datos[o + 3] = by;
    datos[o + 4] = ra > 0.05 ? ra : 0.05;
    datos[o + 5] = rb > 0.05 ? rb : 0.05;
    datos[o + 6] = pel; datos[o + 7] = vida;
    datos[o + 8] = tinta[0]; datos[o + 9] = tinta[1]; datos[o + 10] = tinta[2];
  };

  const componer = () => {
    n = 0;
    for (const m of manchas) {
      tinta = m.c;
      const vida = 1 - lim((m.t - m.moja) / (m.seca - m.moja), 0, 1);
      // Al irse, la pared la absorbe: encoge sin oscurecerse. Con un fundido sobre
      // negro el rojo pasaba por granate y parecía sangre seca.
      const q = lim((m.t - m.fin) / SE_VA, 0, 1);
      const z = 1 - q * q;
      // Se abre de golpe (0,15 s), recoge un pelo por la tensión y se queda.
      const e = 1 - Math.pow(1 - lim(m.t / 0.16, 0, 1), 3);
      const recoge = 1 - 0.09 * lim((m.t - 0.16) / 0.35, 0, 1);
      const k = (0.3 + 0.7 * e) * recoge;
      for (const b of m.bultos) {
        pon(m.x + b.x * k, m.y + b.y * k, m.x + b.x * k, m.y + b.y * k, b.r * k * z, b.r * k * z, 1, vida);
      }
      const cuello = lim((m.t - 0.12) / 0.3, 0, 1);
      for (const d of m.dedos) {
        const c = Math.cos(d.a);
        const s = Math.sin(d.a) * (d.a > 0 && d.a < Math.PI ? m.alarga : 1);
        const l = d.l * e;
        const i0 = m.base * 0.45 * k;
        const tx = m.x + c * l;
        const ty = m.y + s * l;
        const w = d.w * k;
        // los que "rompen" se estrangulan y dejan la punta suelta
        const punta = d.rompe ? d.p * 0.6 * (1 - cuello) : d.p * 0.72;
        const llega = d.rompe ? 1 - 0.42 * cuello : 1;
        pon(m.x + c * i0, m.y + s * i0, m.x + c * l * llega, m.y + s * l * llega, w * z, punta * z, 0.8, vida);
        pon(tx, ty, tx + c * d.p * 0.5, ty + s * d.p * 0.5, d.p * e * z, d.p * 0.8 * e * z, 0.45, vida);
      }
      for (const p of m.motas) {
        const vuela = p.t < p.cae;
        const t = vuela ? 0.016 : 0.004;
        pon(p.x, p.y, p.x - p.vx * t, p.y - p.vy * t, p.r * z, p.r * (vuela ? 0.45 : 0.8) * z, vuela ? 0 : 0.35, vida);
      }
      for (const c of m.chorros) {
        if (c.l <= 0.5) continue;
        const ax = m.x + c.x * k;
        const ay = m.y + c.y * k;
        const av = c.l / c.max;
        const bx = ax + c.desvio * av;
        const by = ay + c.l;
        const hilo = c.r * (0.8 - 0.28 * av);
        pon(ax, ay - m.base * 0.2, bx, by, c.r * 1.2 * z, hilo * z, 0.45, vida); // de una pieza: en dos, se hacía un nudo
        pon(bx, by - c.r * 0.5, bx, by + c.r * 0.35, c.r * 0.9 * z, c.r * 1.12 * z, 0.12, vida); // la lágrima que va delante
      }
    }
    for (const c of colgantes) {
      tinta = c.c;
      // Se hincha colgada del canto, se descuelga y el hilo adelgaza hasta romperse.
      const f = c.t / c.dur;
      const hincha = lim(f / 0.62, 0, 1);
      const suelta = lim((f - 0.55) / 0.45, 0, 1);
      const r = c.r * (0.35 + 0.65 * hincha * (2 - hincha));
      const baja = r * (-0.5 + 1.1 * hincha) + c.r * 4 * suelta * suelta * suelta;
      const y = c.y0 + baja;
      pon(c.x - r * 0.9, c.y0 - r * 0.5, c.x + r * 0.9, c.y0 - r * 0.5, r * 0.9, r * 0.9, 0.3, 1);
      pon(c.x, c.y0 - r * 0.3, c.x, y, r * (1 - 0.62 * suelta), r * (0.9 - 0.62 * suelta), 0, 1);
      pon(c.x, y, c.x, y, r, r, 0, 1);
    }
    for (const g of gotas) {
      tinta = g.c;
      // Recién suelta tiembla (tensión superficial); luego se estira con la velocidad.
      const tiembla = Math.exp(-g.t * 5) * Math.sin(g.t * 34) * 0.12;
      const cola = g.sat ? g.r * 1.2 : g.r * lim(1.1 + g.vy * 0.0042, 1.2, 4.6);
      const r = g.r * (1 + tiembla);
      pon(g.x, g.y, g.x, g.y - cola, r, r * 0.16, 0, 1);
      pon(g.x, g.y, g.x, g.y + r * 0.1, r * 0.7, r * 0.6, 0, 1);
    }
  };

  const pintar = () => {
    componer();
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, CW, CH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (n) {
      gl.useProgram(pCampo);
      gl.uniform2f(uRes, W, H);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, datos, 0, n * CAMPOS);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.useProgram(pLuz);
    gl.uniform2f(uResLuz, W, H);
    gl.bindVertexArray(vacio);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // Las manchas están fijas y la página se mueve: si al hacer scroll un texto queda
  // encima de una, se retira. Se mira UNA cada décima de segundo y solo si hubo scroll.
  let turno = 0;
  let reloj = 0;
  const revisar = (dt: number) => {
    reloj += dt;
    if (reloj < 0.1 || !manchas.length) return;
    reloj = 0;
    const m = manchas[++turno % manchas.length];
    if (m.t > m.fin || Math.abs(m.scroll - window.scrollY) < 4) return;
    m.scroll = window.scrollY;
    if (ocupado(m.x, m.y, m.base)) m.t = m.fin;
  };

  // --------------------------------------------------- vigilar los fps
  // Si en un segundo largo la media no llega a ~48 fps, baja la nitidez un escalón.
  // Si bajar no ayuda (móvil en ahorro de batería, capado a 30), la devuelve y no insiste.
  let suma = 0;
  let cuantos = 0;
  let previa = 0;
  let gracia = 2;
  let fijo = false;
  const vigilar = (ms: number) => {
    if (fijo || ms > 250) return;
    if (gracia > 0) {
      gracia -= ms / 1000;
      return;
    }
    suma += ms;
    if (++cuantos < 75) return;
    const media = suma / cuantos;
    suma = 0;
    cuantos = 0;
    if (previa) {
      if (media > previa * 0.88) {
        calidad = Math.min(1, calidad / 0.72);
        fijo = true;
        medir();
        return;
      }
      previa = 0;
    }
    if (media > 20.8 && calidad > 0.45) {
      previa = media;
      calidad *= 0.72;
      gracia = 0.5;
      medir();
    }
  };

  let antes = 0;
  let parado = false;
  const frame = (t: number) => {
    // Se reprograma ANTES de dibujar: pase lo que pase, el fondo sigue vivo.
    requestAnimationFrame(frame);
    if (!viva || parado) {
      antes = t;
      return;
    }
    const ms = t - (antes || t);
    antes = t;
    vigilar(ms);
    const dt = Math.min(ms, 50) / 1000;
    revisar(dt);
    // Dos pasos si el frame es largo: los impactos no saltan.
    if (dt > 0.02) {
      paso(dt / 2, true);
      paso(dt / 2, true);
    } else {
      paso(dt, true);
    }
    pintar();
  };

  /** Pared ya vivida: unas manchas de antes, para no arrancar en vacío. */
  const poso = (cuantas: number) => {
    const arriba = cantoHeader() + 60;
    for (let i = 0; i < cuantas; i++) {
      const lado = i % 2 ? R(0.6, 0.97) : R(0.03, 0.4);
      const r = estrecho ? R(4, 6) : R(5, 8);
      const y = dondeCae(W * lado, r, arriba);
      if (y < H) reventar(W * lado, y, r);
      for (let j = entero(20, 110); j > 0; j--) paso(1 / 30, false);
    }
  };

  const iniciar = () => {
    viva = montar() && medir();
    if (!viva) cv.style.display = 'none';
    return viva;
  };
  if (!iniciar()) return;

  let anchoPrevio = W;
  let altoPrevio = H;
  window.addEventListener(
    'resize',
    () => {
      // La barra del navegador del móvil dispara resize al hacer scroll: rehacer las
      // texturas ahí daría tirones. Solo se rehace si el lienzo cambia de verdad.
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (w === anchoPrevio && Math.abs(h - altoPrevio) < 2) return;
      anchoPrevio = w;
      altoPrevio = h;
      medir();
      if (QUIETO) pintar();
    },
    { passive: true }
  );
  cv.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); // el móvil puede quitar la GPU en segundo plano: se recupera
    viva = false;
  });
  cv.addEventListener('webglcontextrestored', () => {
    if (iniciar() && QUIETO) pintar();
  });

  if (QUIETO) {
    poso(5);
    for (const m of manchas) m.t = Math.min(m.t, m.moja);
    pintar();
    return;
  }
  poso(estrecho ? 3 : 5);
  requestAnimationFrame(frame);

  // Banco de pruebas, solo en desarrollo: congelar y avanzar a mano.
  if (import.meta.env.DEV) {
    (window as unknown as Record<string, unknown>).__pintura = {
      para: (v = true) => { parado = v; },
      limpia: () => { colgantes.length = gotas.length = manchas.length = 0; },
      cuelga: (x: number, r: number) => { colgantes.push({ x, c: tono(), y0: cantoHeader() - 2, r, t: 0, dur: 1.4 }); },
      revienta: reventar,
      paleta: (hex: string[]) => { COLORES.splice(0, 99, ...hex.map(lineal)); },
      avanza: (s: number) => { for (let i = Math.round(s * 120); i > 0; i--) paso(1 / 120, false); pintar(); },
      fotograma: (s: number) => { paso(s, true); revisar(s); pintar(); },
      estado: () => ({ piezas: n, manchas: manchas.length, gotas: gotas.length, calidad, lienzo: [cv.width, cv.height], campo: [CW, CH] }),
      mide: (veces: number) => {
        const px = new Uint8Array(4);
        const t0 = performance.now();
        for (let i = 0; i < veces; i++) { paso(1 / 60, true); pintar(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
        return (performance.now() - t0) / veces;
      }
    };
  }
}
