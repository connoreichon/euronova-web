# PENDIENTES · Pinturas Euronova (registro de trabajo)

> Documento de traspaso para poder continuar el trabajo sin perder nada.
> Web en vivo: **https://euronova.pages.dev** (Cloudflare Pages, deploy automático al hacer push a `main`).
> Stack: Astro 7 + Tailwind v4. Datos centralizados en `src/data/site.ts`. Ver también `HANDOFF.md`.

Última actualización: 2026-12-17.

---

## ✅ HECHO (17-12-2026)

- **Menú más grande**: móvil de 12 a 16 px (crece con la pantalla) y ordenador de 13 a 16,
  en blanco puro y seminegrita. En móvil "Color" y "Cartas" (cortos) para que quepan las
  cinco sin deslizar: antes "Tienda" no se veía. En tablet el menú se partía en 2-3 líneas;
  ahora va en segunda fila hasta 1024 px.
- **Teléfono, WhatsApp y correo de la tienda** puestos en `src/data/site.ts`.
- **GOTAS NUEVAS (pintura líquida en WebGL)**: `src/lib/pintura.ts`. Se descuelgan del
  canto rojo del header, caen, revientan y chorrean, con luz y brillo de pintura fresca.
  Las piezas se funden solas (campo de grosor), no son siluetas pegadas.
  - Color en UNA línea: `COLORES`. Van en rojo; probado también con azul y amarillo.
  - Lecciones: chorros finos y fundido a negro PARECEN SANGRE (por eso son cortos,
    gordos y al irse encogen). Dedos a espacios iguales = erizo.
  - No revientan sobre texto ni botones, y si el scroll pone un texto encima, se retiran.
  - Medido: 60 fps, 0,5 ms por frame (RTX 4060 Ti); 60 con la CPU frenada 6x; 30 sin GPU.
    Si el aparato no llega, baja la nitidez sola. Sin probar en un móvil físico.
  - **La pared arranca SIEMPRE limpia** (lo pidió Ale): nada de manchas previas. La primera
    gota nace cuando el rojo de portada ya ha pasado bajo el header. Mientras el rojo tapa
    la pantalla el motor está parado; la mancha que queda tapada por una zona roja se borra.
    OJO: si se añade una sección con fondo OPACO, sumarla a `TAPAN` en `pintura.ts`.
  - Cada gota tiene su forma (`nuevaForma`): cola torcida, grumo a un lado y tamaño
    distinto. La lágrima simétrica se veía "demasiado perfecta".
  - En desarrollo, `window.__pintura` congela y avanza a mano. No va a producción.
- **BUSCADOR DE /cartas ROTO desde el 11-jul**: buscar "7016" seguía enseñando los 213
  colores. `.color-item { display: flex }` (global.css, fuera de las capas de Tailwind)
  ganaba a la utilidad `hidden` que pone el filtro. Arreglado con `:not(.hidden)`.
  REGLA: en `global.css` no dar `display` a nada que el JS esconda con `hidden`.
  Además, al buscar desde la lupa flotante la página sube al resultado.
- **Portada 8 px más ancha que el móvil**: los halos `.halo-rojo::before` sobresalían y
  el botón de WhatsApp quedaba cortado por abajo. `main { overflow-x: clip }`.
- **Datos para Google**: horario partido (7:30-13:30 / 16:00-19:30, antes decía abierto a
  mediodía), fuera `aggregateRating` (no está permitido marcar la propia nota de Google) y
  `robots.txt` apuntando al sitemap de euronova.pages.dev (seguía el de GitHub Pages).
- **Rótulo real sobre el mapa** (`Ubicacion.astro`, `marca/rotulo.svg`).
- "Abierto ahora" usa la hora de España aunque el móvil esté en otra zona horaria.
- Nosotros: "Carta física" llevaba el icono de WhatsApp y abría /cartas. Ahora, flecha.
- Productos: fuera "5 en la gama" (contaba fichas de muestra, no el catálogo real).
- `public/pruebas-logo` estaba publicado: movido a `material-cliente/pruebas-logo`.

## ✅ HECHO (julio-agosto, ya desplegado)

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
- **Logo SIN filete (29-ago)**: el filete de 1,1 px se veia tembloroso, "sin pulso".
  Causa: `paint-order="stroke"` hace que el relleno tape la mitad interior del trazo,
  asi que de 1,1 px solo quedaban 0,55 px a la vista -> otra vez por debajo del pixel.
  Se probaron 2,2 px (solido pero mucho mas gordo que el pelo original, parece
  pegatina) y sin filete. DECIDIDO: sin filete. A 40 px un pelo no aporta, solo ruido,
  y asi cabecera y pie son coherentes (ninguno lleva contorno). El filete original
  sigue en `marca/euronova-arte-original.svg` para imprenta.
- **HEADER/HERO (29-ago)**: dos fallos que el usuario canto por separado.
  (1) SEPARACION: el hero reservaba el hueco del header con un `pt-28` a ojo. En movil
  el header mide 118 px (el menu baja a segunda fila) y el texto empezaba en 112 px:
  **-6 px**, o sea que arrancaba POR DETRAS de la barra. Por eso "se mezclaban las
  letras". Ahora el Header mide su alto real y lo publica en `--alto-header`; el hero
  usa `calc(var(--alto-header) + 3.5rem)` y las paginas interiores la clase
  `.bajo-header`. Las anclas (`scroll-margin-top`) tambien salen de esa variable.
  REGLA: nunca volver a reservar el hueco del header con un numero a ojo.
  (2) COLOR: la barra solida era rojo PLANO y el hero lleva vineta y veladuras
  granate que ademas cambian segun donde estes -> nunca van a casar, y el encuentro
  se leia como un fallo. No se puede igualar: se DISENA. La barra remata con el mismo
  filo del rotulo de la tienda (linea negra + linea blanca) y una sombra mas presente,
  asi la union es un detalle de marca y no un corte.
  (3) El fondo del header ya NO hace fundido (`transition` solo de `box-shadow`) y
  entra a los 8 px de scroll: durante los 300 ms de fundido la barra quedaba
  semitransparente y se leian las letras por detras.
- **Ultimo hueco de cache tapado (29-ago)**: `brocha-cursor.png` (el cursor de
  brocha) se construia dentro de un `<script>` de CLIENTE, donde `asset()` no llega
  (calcula el hash con node:fs, solo en compilacion). Era el unico /public que
  llegaba sin `?v=`. Ahora la ruta versionada se deja en `<body data-brocha=...>` y
  el script la lee de ahi. REGLA: si una ruta de /public hace falta en JS de cliente,
  pasarla por un data-attribute desde el frontmatter, nunca construirla a mano.
- **BUG de las versiones dobles (29-ago)**: quedaban cuatro `?v=6`/`?v=3` escritos a
  mano que, sumados a la version automatica, daban URLs como `foto.webp?v=abc?v=6`.
  Retirados (Hero, ProductosDestacados y productos/[slug]).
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

**Antes de darla por publicada de verdad**
1. **Confirmar el teléfono**: desde el 17-12-2026 va `641 10 93 80` (lo dio Ale) en
   llamada y WhatsApp. No coincide con los que había apuntados antes: probar que la tienda
   contesta y que ese móvil tiene WhatsApp.
2. **Aviso legal y privacidad**: no hay. Hacen falta los datos del titular confirmados.
3. **Dominio**: `euronova.es` está registrado (Dinahosting) y tiene correo, pero no web.
   Si es de la tienda, se puede apuntar aquí. Cambiar entonces `site` en
   `astro.config.mjs` y la línea `Sitemap` de `public/robots.txt`.

**Del cliente**: foto real de la tienda, horario de sábados, 3 reseñas reales de Google,
carta Eurotrend, año de apertura.

**De diseño**
4. **Fachada del probador** (`simulador/fachada.jpg` + `fachada-mask.png`): cambiarla por
   una sencilla pero con gracia. Hubo un intento el 29-jul y se revirtió.
5. **Decidir el rojo**: oficial `#e3000f` (vectorial) o `#d2262b` (el de la web, sacado de
   una foto). Ahora conviven: el rótulo del mapa lleva el oficial.
6. **Sin usar**: `marca/sello-tienda-de-pinturas.svg`.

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
