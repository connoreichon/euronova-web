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
/** Lo que hace distinta a cada gota: ninguna gota de pintura cae con silueta de dibujo. */
type Forma = {
  dobla: number; // cuánto se tuerce la cola, en radios
  giro: number; // a qué ritmo culebrea
  fase: number;
  largo: number; // 0,55 = rechoncha, 1,5 = estirada
  nudos: [number, number, number]; // grosor de la cola por tramos
  bulto: [number, number, number]; // grumo descentrado: x, y, radio
};
type Colgante = { x: number; y0: number; r: number; t: number; dur: number; c: Tinte; f: Forma };
type Gota = { x: number; y: number; vy: number; r: number; t: number; fin: number; sat: boolean; c: Tinte; f: Forma };
type Dedo = { a: number; l: number; w: number; p: number; rompe: boolean };
type Mota = { x: number; y: number; vx: number; vy: number; r: number; t: number; cae: number };
type Chorro = { x: number; y: number; l: number; max: number; v: number; r: number; espera: number; fase: number; desvio: number };
type Mancha = {
  x: number; y: number; r: number; base: number; t: number; c: Tinte;
  moja: number; seca: number; fin: number; alarga: number;
  bultos: { x: number; y: number; r: number }[];
  dedos: Dedo[]; motas: Mota[]; chorros: Chorro[];
};

const nuevaForma = (): Forma => ({
  dobla: R(0.12, 0.6) * (Math.random() < 0.5 ? -1 : 1),
  giro: R(5, 12),
  fase: R(0, 6.3),
  largo: R(0.55, 1.5),
  nudos: [R(0.55, 0.92), R(0.26, 0.58), R(0.07, 0.3)],
  bulto: [R(-0.42, 0.42), R(-0.55, 0.3), R(0.5, 0.82)]
});

// Lo que tapa el lienzo: zonas rojas, pie y vídeos de fondo. Si se añade a la web una
// sección con fondo OPACO, hay que sumarla aquí o la pintura reventará detrás de ella.
const TAPAN = '.hero-fondo,.hero-seam,.seccion-roja,.site-footer,section.bg-negro,.video-hero__media';

const TOPE = 1400; // piezas por frame (en la práctica, 100-300)
const CAMPOS = 12; // floats por pieza

export function arrancarPintura(cv: HTMLCanvasElement): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const gl = cv.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power'
  });
  if (!gl) return; // sin WebGL2 la web se ve igual, solo que sin gotas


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

  // Franjas del lienzo tapadas por zonas opacas, en px de pantalla.
  const tapas = [...document.querySelectorAll<HTMLElement>(TAPAN)];
  let franjas: [number, number][] = [];
  const mirarTapas = () => {
    const alto = window.innerHeight;
    franjas = [];
    for (const e of tapas) {
      const b = e.getBoundingClientRect();
      if (b.height && b.bottom > 0 && b.top < alto) franjas.push([b.top, b.bottom]);
    }
  };
  const tapado = (y: number) => franjas.some(([a, b]) => y >= a - 1 && y <= b + 1);
  /** ¿Se ve algo de fondo negro por debajo del header? */
  const hayNegro = () => {
    const alto = window.innerHeight;
    for (let y = cantoHeader() + 6; y < alto; y += 24) if (!tapado(y)) return true;
    return false;
  };

  // ¿Hay algo que leer o pulsar ahí? La pintura no revienta encima: estorbaría.
  const LEGIBLE = 'p,h1,h2,h3,h4,li,a,button,dt,dd,span,label,td,th,input,iframe,img,svg';
  const ocupado = (x: number, y: number, rad: number) => {
    if (tapado(y - rad) || tapado(y) || tapado(y + rad * 2.5)) return true;
    for (const [dx, dy] of [[0, 0], [-rad, 0], [rad, 0], [0, -rad], [0, rad], [0, rad * 1.8], [0, rad * 2.5]]) {
      if (document.elementFromPoint(x + dx, y + dy)?.closest(LEGIBLE)) return true;
    }
    return false;
  };
  /** Altura libre para reventar en esa vertical; si no hay, la gota pasa de largo. */
  const dondeCae = (x: number, r: number, desde: number) => {
    for (let i = 0; i < 18; i++) {
      const y = R(desde, Math.min(H, window.innerHeight) * 0.92);
      const pegada = manchas.some((m) => Math.hypot(m.x - x, m.y - y) < m.base * 5);
      if (!pegada && !ocupado(x, y, r * 4.3)) return y;
    }
    return H + 80;
  };

  let ultimaX = -1;
  let estrenadas = 0; // las tres primeras salen seguidas: es el estreno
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
    estrenadas++;
    colgantes.push({
      x,
      c: tono(),
      y0: cantoHeader() - 2,
      f: nuevaForma(),
      // muchas chicas y alguna grande
      r: estrecho ? 2.2 + 2.7 * Math.pow(Math.random(), 1.6) : 2.5 + 3.8 * Math.pow(Math.random(), 1.6),
      t: 0,
      dur: estrenadas < 3 ? R(0.55, 0.8) : R(1, 1.8)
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
      x, y, r, base, t: 0, c, moja, seca,
      fin: seca + R(1, 3), alarga, bultos, dedos, motas, chorros
    });
  };

  let espera = 0.15;
  const paso = (dt: number, nacen: boolean) => {
    if (nacen) {
      espera -= dt;
      // Solo gotea si el canto del header da al negro: desde una zona roja no se vería.
      if (espera <= 0 && !tapado(cantoHeader() + 8)) {
        espera = estrenadas < 3 ? R(0.25, 0.5) : estrecho ? R(0.7, 1.5) : R(0.35, 0.9);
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
        gotas.push({ x: c.x, y, vy: 95, r: c.r, t: 0, fin, sat: false, c: c.c, f: c.f });
        // Al romperse el hilo quedan una o dos gotitas rezagadas.
        for (let j = entero(0, 3); j > 0; j--) {
          gotas.push({
            x: c.x + R(-0.9, 0.9), y: y - c.r * (1.4 + j * R(0.7, 1.4)), vy: R(25, 80),
            r: c.r * R(0.14, 0.4), t: 0, fin: fin + R(-8, 10), sat: true, c: c.c, f: c.f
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
        // El sitio se eligió al soltarse: si desde entonces ha habido scroll, puede que
        // ahora haya letras debajo. Se vuelve a mirar y, si las hay, pasa de largo.
        if (g.fin < H && ocupado(g.x, g.fin, g.r * 3.7)) {
          g.fin = H + 80;
          continue;
        }
        // la rezagada no revienta: se suma a la mancha que ya hay debajo
        if (!g.sat && g.fin < H) reventar(g.x, g.fin, g.r * 1.4, g.c);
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
      const f2 = c.f;
      const vence = f2.dobla * r * 0.5 * suelta; // se vence hacia un lado al soltarse
      pon(c.x - r * (0.9 + f2.dobla * 0.5), c.y0 - r * 0.5, c.x + r * (0.9 - f2.dobla * 0.5), c.y0 - r * 0.5, r * 0.9, r * 0.8, 0.3, 1);
      pon(c.x, c.y0 - r * 0.3, c.x + vence, y, r * (1 - 0.62 * suelta), r * (0.9 - 0.62 * suelta), 0, 1);
      pon(c.x + vence, y, c.x + vence, y, r, r, 0, 1);
      pon(c.x + vence + f2.bulto[0] * r, y + f2.bulto[1] * r, c.x + vence + f2.bulto[0] * r, y + f2.bulto[1] * r, r * f2.bulto[2] * hincha, r * f2.bulto[2] * hincha, 0, 1);
    }
    for (const g of gotas) {
      tinta = g.c;
      if (g.sat) {
        pon(g.x, g.y, g.x + g.f.dobla * g.r, g.y - g.r * 1.3, g.r, g.r * 0.4, 0, 1);
        continue;
      }
      // La pintura no cae con silueta de lágrima: tiembla, lleva un grumo a un lado y
      // arrastra una cola torcida que culebrea y se adelgaza a trozos.
      const f = g.f;
      const tiembla = (0.05 + 0.16 * Math.exp(-g.t * 2.2)) * Math.sin(g.t * f.giro * 3.1 + f.fase);
      const r = g.r * (1 + tiembla * 0.6);
      const cola = g.r * lim(1 + g.vy * 0.0036, 1.1, 4) * f.largo * (1 - tiembla);
      pon(g.x, g.y, g.x, g.y, r, r, 0, 1);
      pon(g.x + f.bulto[0] * r, g.y + f.bulto[1] * r, g.x + f.bulto[0] * r * 1.3, g.y + (f.bulto[1] - 0.3) * r, r * f.bulto[2], r * f.bulto[2] * 0.7, 0, 1);
      let px = g.x;
      let py = g.y;
      let pr = r * 0.92;
      for (let i = 0; i < 3; i++) {
        const q = i === 0 ? 0.4 : i === 1 ? 0.74 : 1.06;
        const nx = g.x + f.dobla * g.r * Math.sin(f.fase + g.t * f.giro + i * 1.25) * q * 1.3;
        const ny = g.y - (cola + g.r * 0.4) * q;
        const nr = g.r * f.nudos[i];
        pon(px, py, nx, ny, pr * 0.9, nr, 0, 1);
        px = nx; py = ny; pr = nr;
      }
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

  // Las manchas están fijas y la página se mueve. Diez veces por segundo:
  //  - la que queda tapada por una zona roja se borra, para que al destaparla la pared
  //    esté limpia y no aparezcan manchas que nadie ha visto caer;
  //  - si el scroll pone un texto encima de otra, esa se retira (se mira una por turno).
  let turno = 0;
  let reloj = 1;
  let negro = false;
  const revisar = (dt: number) => {
    reloj += dt;
    if (reloj < 0.1) return;
    reloj = 0;
    mirarTapas();
    negro = hayNegro();
    if (!negro) {
      colgantes.length = gotas.length = manchas.length = 0;
      return;
    }
    for (let i = manchas.length - 1; i >= 0; i--) {
      const m = manchas[i];
      if (tapado(m.y - m.base * 1.4) && tapado(m.y) && tapado(m.y + m.base * 2.4)) manchas.splice(i, 1);
    }
    if (!manchas.length) return;
    const m = manchas[++turno % manchas.length];
    if (m.t < m.fin && ocupado(m.x, m.y, m.base * 0.85)) m.t = m.fin;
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
  let sucio = true; // queda algo dibujado por borrar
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
    // Mientras el rojo tapa toda la pantalla no hay pintura que mover ni que dibujar.
    if (!negro && !sucio) return;
    sucio = negro;
    // Dos pasos si el frame es largo: los impactos no saltan.
    if (dt > 0.02) {
      paso(dt / 2, true);
      paso(dt / 2, true);
    } else {
      paso(dt, true);
    }
    pintar();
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
    },
    { passive: true }
  );
  cv.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); // el móvil puede quitar la GPU en segundo plano: se recupera
    viva = false;
  });
  cv.addEventListener('webglcontextrestored', () => {
    iniciar();
  });

  // La pared arranca LIMPIA: la primera mancha es la de la primera gota que se ve caer.
  requestAnimationFrame(frame);

  // Banco de pruebas, solo en desarrollo: congelar y avanzar a mano.
  if (import.meta.env.DEV) {
    (window as unknown as Record<string, unknown>).__pintura = {
      para: (v = true) => { parado = v; },
      limpia: () => { colgantes.length = gotas.length = manchas.length = 0; },
      cuelga: (x: number, r: number) => { colgantes.push({ x, c: tono(), f: nuevaForma(), y0: cantoHeader() - 2, r, t: 0, dur: 1.4 }); },
      revienta: reventar,
      paleta: (hex: string[]) => { COLORES.splice(0, 99, ...hex.map(lineal)); },
      avanza: (s: number) => { for (let i = Math.round(s * 120); i > 0; i--) paso(1 / 120, false); pintar(); },
      fotograma: (s: number) => { revisar(s); if (negro) paso(s, true); pintar(); },
      tapan: () => manchas.filter((m) => m.t < m.fin && ocupado(m.x, m.y, m.base * 0.85)).length,
      estado: () => ({ piezas: n, manchas: manchas.length, gotas: gotas.length, colgantes: colgantes.length, negro, estrenadas, calidad, lienzo: [cv.width, cv.height], campo: [CW, CH] }),
      mide: (veces: number) => {
        const px = new Uint8Array(4);
        const t0 = performance.now();
        for (let i = 0; i < veces; i++) { paso(1 / 60, true); pintar(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
        return (performance.now() - t0) / veces;
      }
    };
  }
}
