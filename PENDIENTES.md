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

## ⏳ PENDIENTE (por hacer)

1. **Fachada del probador** (`public/assets/img/simulador/fachada.jpg` + `fachada-mask.png`):
   cambiar por una fachada sencilla pero que mole + regenerar la máscara (blanco = muro
   pintable). Mantener probar/dividir colores. El probador es `Tintometria.astro` (#color).
2. **Fondo negro con gotas de pintura**: al usuario NO le gustan los fondos negros
   actuales ("veo distintos negros", "cuadraditos"). Quiere **negro unificado** con
   **gotitas de pintura cayendo e impactando** de forma procedural, orgánica, fluida y
   con calidad (animación + textura de gotas/salpicaduras). Los fondos ROJOS sí le gustan.
3. **Mover CTA "mejor en persona"** (`CTAFinal.astro`) para que vaya **junto a Google
   Maps** (`Ubicacion.astro`): texto "mejor ven en persona" al lado del mapa.
4. **Ficha de producto BUPISA Nakar** (interior): recortar el bote a PNG (tamaño
   ESTÁNDAR fijo, plantilla reutilizable; asa siempre hacia atrás o todas sin asa) +
   descripción de la ficha técnica (buscar en bupisa.com). Va en Pinturas de Interior.
   ⚠️ BLOQUEADO: la foto del bote se pegó en el chat y NO es accesible como archivo.
5. **Bugs móvil/PC de /cartas y probador** (de la última captura):
   - Móvil: el mini-selector RAL/NCS/EUROTREND + lupa (`#mini-cartas`) queda **solapado
     por el header** → bajar su `top`.
   - PC: ese mini-buscador **no aparece** → revisar el IntersectionObserver / visibilidad.
   - Móvil: **bordes gruesos feos** en el apartado "muestra de la pared" del probador →
     afinar/quitar esos bordes.

---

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
