# PENDIENTES · Pinturas Euronova (registro de trabajo)

> Documento de traspaso para poder continuar el trabajo sin perder nada.
> Web en vivo: **https://euronova.pages.dev** (Cloudflare Pages, deploy automático al hacer push a `main`).
> Stack: Astro 7 + Tailwind v4. Datos centralizados en `src/data/site.ts`. Ver también `HANDOFF.md`.

Última actualización: 2026-08-28.

---

## ✅ HECHO (esta tanda, ya desplegado)

- **Privacidad**: teléfono y WhatsApp reales → **ficticios** en `src/data/site.ts`
  (tel `951 23 45 67`, WhatsApp `34612345678`). ⚠️ Restaurar los reales antes de
  publicar en dominio definitivo (los reales están en la memoria del asistente).
- **Cloudflare**: `astro.config.mjs` base `/`, `public/_headers` con seguridad+CSP.
- **SEO**: meta keywords (5) + robots en `Base.astro`.
- **Carta RAL**: eliminada RAL Design (solo RAL Clásico, 213).
- **Ficha de color compartida** (`src/components/FichaColor.astro`): las muestras del
  hero y de /cartas abren una ficha grande; favoritos (localStorage
  `euronova:favcolores`, máx **20**) sincronizados en vivo con "Imagina tu pared"
  vía evento `euronova:favchange`. A11y: teclado, foco, scroll-lock.
- **Rojo de marca**: hero y header en `--color-rojo #d2262b` (no granate).
- **Cartas /cartas**: pestañas RAL/NCS/Eurotrend rediseñadas (vidrio + barra de
  acento); EUROTREND ya no se sale del marco.
- **Paneles oscuros**: tarjetas del "proceso" y "Nota del mostrador" de crema →
  vidrio oscuro premium.
- **Marcas**: cinta (marquee) en movimiento continuo que **NO se para** al hover;
  título "Trabajamos con marcas de confianza"; quitada la frase "¿Buscas otra marca…".
- **Transición rojo→negro**: seam sin escalón + hairline rojo difuminado en el footer.
- **CACHE RESUELTA DE RAIZ (29-ago)**: el cliente decia "sigo sin ver los cambios"
  y tenia razon. `public/_headers` cachea `/assets/*` una hora; al reemplazar el
  logo MANTENIENDO EL NOMBRE, el navegador seguia sirviendo el viejo. El componente
  antiguo llevaba un `?v=2` a mano justo para esto y AL REESCRIBIRLO SE PERDIO.
  Ya no se parchea a mano: `src/lib/asset.ts` calcula el **hash del contenido** del
  archivo en tiempo de compilacion y lo pega como `?v=<hash8>`. Cambia solo cuando
  cambia el archivo, y cubre los 42 usos de `asset()` — logo, iconos, fotos de
  categorias, fachada del probador... todo lo que se sustituye con el mismo nombre.
  El hash NO viaja al navegador (verificado: 0 archivos del build citan node:fs).
  REGLA: para imagenes de /public usar SIEMPRE `asset()`, nunca la ruta a pelo.
- **Filete del logo (29-ago)**: el logo se veia mal en la cabecera y el usuario lo
  canto: "pinturas" con un contorno gordo, "Euronov@" sin contorno y con los bordes
  llenos de ampollas. NO era gusto, era un defecto de render: el arte del rotulista
  trae el filete blanco HORNEADO (formas blancas debajo de las letras) con un grosor
  fijo pensado para un rotulo de metros. A 40 px de cabecera ese filete mide 0,27 px,
  el navegador no puede pintarlo y lo reparte en gris irregular; y en "pinturas",
  al ser letra mas pequena, el mismo filete queda proporcionalmente gordo. De ahi que
  cada palabra saliera con un contorno distinto.
  Arreglo: quitar el blanco horneado y reponer el filete como TRAZO con
  `vector-effect="non-scaling-stroke"` (grosor en PIXELES DE PANTALLA, constante se
  vea al tamano que se vea). Constante `FILETE` en `scripts/logo-oficial.py`.
  El arte tal cual queda guardado en `marca/euronova-arte-original.svg` para imprenta.
  LECCION: un logo de rotulo NUNCA se mete tal cual en una cabecera web; los grosores
  pensados para metros se deshacen por debajo del pixel.
- **Fondo negro unificado + gotas (28-ago)**: las gotas llevaban tiempo MUERTAS.
  `ctx.ellipse` recibia un radio negativo (las subgotas salen hacia arriba, `vy` < 0,
  y el estirado se restaba del radio); la excepcion cortaba `frame()` ANTES del
  `requestAnimationFrame` final, asi que la animacion moria en el primer impacto y
  dejaba el lienzo en negro para toda la sesion. Reescrito `FondoGotas.astro`:
  - el bucle se reprograma al PRINCIPIO del frame (un fallo de dibujo ya no lo mata)
  - gotas en forma de lagrima con rastro, no elipses; profundidad (las de delante
    mas grandes, rapidas y opacas); manchas de impacto irregulares que "florecen",
    con picos y salpicones satelite; regueros que pierden fuerza al bajar
  - se para sola con la pestana en segundo plano y respeta prefers-reduced-motion
  - coste medido: 0,18 ms/frame en el peor caso (93x por debajo de los 16,7 ms)
- **Negro unificado (28-ago)**: fuera `.sec-alt`, el velo de 2,2% de luz que llevaban
  SIETE secciones oscuras seguidas. Cada una repetia el mismo escalon en su costura y
  eso era lo que se veia como "negros distintos". Ahora el negro es UNO: el fondo fijo
  del body. Y el grano pasa de mosaico de 180 px a 500 px (los "cuadraditos" eran la
  repeticion del mosaico). El grano del hero rojo NO se toca: ese fondo le gusta.
- **Logo OFICIAL (28-ago)**: el cliente entregó el **vectorial completo**, guardado en
  `material-cliente/LOGO-oficial.pdf`. Se acabaron los PNG recortados a mano.
  `python scripts/logo-oficial.py` lo trocea en SVG (nítidos a cualquier tamaño):
  - `marca/euronova.svg` — logo principal (letras negras + halo blanco del rótulo),
    para el rojo de marca y fondos claros. Va en la cabecera.
  - `marca/euronova-blanco.svg` — letras en blanco, llama azul. Para fondos oscuros.
    Va en el pie (antes ahí solo había texto).
  - `marca/rotulo.svg` — el cartel entero de la tienda (banda roja + sello). SIN USAR
    todavía: buena pieza para la sección de ubicación ("busca este rótulo").
  - `marca/sello-tienda-de-pinturas.svg` — el recuadro negro. SIN USAR todavía.
  - `marca/isotipo-e.svg` — la E característica suelta.
  - `favicon.png`, `apple-touch-icon.png`, `icon.svg` — la E en blanco sobre el rojo.
  Componente: `LogoEuronova.astro` con `variant="color" | "blanco"`.
  ⚠️ Los SVG se REGENERAN: no editarlos a mano.
  ⚠️ El logo oficial **no lleva eslogan** ("La vida es del color que tú quieras
  pintarla" estaba en el PNG viejo). Si el cliente lo quiere, hay que pedirlo aparte.

---

## PENDIENTE (por hacer)

1. **Fachada del probador** (`public/assets/img/simulador/fachada.jpg` + `fachada-mask.png`):
   cambiar por una fachada sencilla pero que mole + regenerar la mascara (blanco = muro
   pintable). Mantener probar/dividir colores. El probador es `Tintometria.astro` (#color).
2. **Mover CTA "mejor en persona"** (`CTAFinal.astro`) para que vaya **junto a Google
   Maps** (`Ubicacion.astro`): texto "mejor ven en persona" al lado del mapa.
3. **Ficha de producto BUPISA Nakar** (interior): recortar el bote a PNG (tamano
   ESTANDAR fijo, plantilla reutilizable; asa siempre hacia atras o todas sin asa) +
   descripcion de la ficha tecnica (buscar en bupisa.com). Va en Pinturas de Interior.
   BLOQUEADO: la foto del bote se pego en el chat y NO es accesible como archivo.
4. **Bugs movil/PC de /cartas y probador** (de la ultima captura):
   - Movil: el mini-selector RAL/NCS/EUROTREND + lupa (`#mini-cartas`) queda **solapado
     por el header** -> bajar su `top`.
   - PC: ese mini-buscador **no aparece** -> revisar el IntersectionObserver / visibilidad.
   - Movil: **bordes gruesos feos** en el apartado "muestra de la pared" del probador ->
     afinar/quitar esos bordes.
5. **Decidir el rojo**: oficial `#e3000f` (del vectorial) vs `#d2262b` (el de la web,
   sacado de una foto). Ver notas tecnicas.
6. **Sin usar todavia**: `marca/rotulo.svg` (el cartel entero de la tienda) y
   `marca/sello-tienda-de-pinturas.svg`. Encajan en la seccion de ubicacion.


## 🧰 NOTAS TÉCNICAS / GOTCHAS

- **Imágenes pegadas en el chat NO se guardan en disco** → para editarlas hay que pedir
  al usuario que las deje como archivo (p. ej. en `Downloads` o `material-cliente/`).
- **pymupdf** instalado (pip) para renderizar el PDF del logo (reversible: `pip uninstall pymupdf`).
- **Capturador del navegador integrado** (`mcp__Claude_Browser__ screenshot`) se cuelga
  con frecuencia → verificar por JS (getComputedStyle) o Chrome real.
- Un solo negro de marca: `--color-rojo #d2262b`, `--color-rojo-800/900` granates;
  negro base `#171111`.
- ⚠️ **ROJO A DECIDIR**: el vectorial oficial usa `#e3000f` (rojo puro, más vivo); la
  web usa `#d2262b`, que se sacó de una FOTO del rótulo (y las fotos apagan el color).
  El logo se ve bien en los dos. Pendiente de decisión del usuario.
- Reglas del cliente: español de España; no instalar/tocar cosas sin avisar; diseño
  mobile-first; nada de fondos crema (rechazados); logos de marca sobre fondo claro.
