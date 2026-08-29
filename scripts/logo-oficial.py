"""
Genera las piezas de marca de Pinturas Euronova a partir del ARTE VECTORIAL OFICIAL
del cliente (material-cliente/LOGO-oficial.pdf).

No rasteriza: extrae los trazos del PDF y los reparte en varios SVG, para que el
logo quede nitido a cualquier tamano y se pueda recolorear.

Uso:  python scripts/logo-oficial.py
Requiere: pymupdf (pip install pymupdf)
"""

import re
from pathlib import Path

import fitz

RAIZ = Path(__file__).resolve().parent.parent
PDF = RAIZ / "material-cliente" / "LOGO-oficial.pdf"
SALIDA = RAIZ / "public" / "assets" / "marca"

# Colores oficiales leidos del vectorial
NEGRO = ("#1a1a18", "#010005")
BLANCO = "#ffffff"
ROJO = "#e3000f"  # el rojo del rotulo, medido en el vectorial
AZUL = "#0062a8"  # la llama

# Regiones del PDF (coordenadas de pagina, en puntos)
ROTULO = fitz.Rect(21.5, 43.5, 812.4, 123.7)   # banda roja + sello
LOCKUP = fitz.Rect(28.6, 231.9, 749.9, 416.5)  # pinturas + llama + Euronov@
SELLO = fitz.Rect(725.7, 50.2, 800.1, 105.4)   # recuadro "tienda de pinturas"
ISOTIPO = fitz.Rect(28.6, 312.5, 134.6, 416.5)  # la E caracteristica

ALTO_PAGINA = None  # se rellena al abrir el PDF


def bbox_de_trazo(d_attr):
    """bbox en coordenadas de PAGINA a partir del atributo d (que va volteado en Y).

    Hay que interpretar los comandos: H lleva solo una X y V solo una Y, asi que
    no se puede leer la lista de numeros como pares x,y sin mas.
    """
    x = y = 0.0
    xs, ys = [], []
    for cmd, args in re.findall(r"([MLHVCZ])([^MLHVCZ]*)", d_attr):
        n = [float(v) for v in re.findall(r"-?\d*\.?\d+(?:[eE][-+]?\d+)?", args)]
        if cmd in "ML":
            for i in range(0, len(n) - 1, 2):
                x, y = n[i], n[i + 1]
                xs.append(x)
                ys.append(y)
        elif cmd == "H":
            for v in n:
                x = v
                xs.append(x)
                ys.append(y)
        elif cmd == "V":
            for v in n:
                y = v
                xs.append(x)
                ys.append(y)
        elif cmd == "C":
            for i in range(0, len(n) - 5, 6):
                trozo = n[i:i + 6]
                xs.extend(trozo[0::2])
                ys.extend(trozo[1::2])
                x, y = trozo[4], trozo[5]
    return fitz.Rect(min(xs), ALTO_PAGINA - max(ys), max(xs), ALTO_PAGINA - min(ys))


def escribir_svg(destino, trazos, region, margen=1.5, recolorear=None, titulo=""):
    r = fitz.Rect(region) + (-margen, -margen, margen, margen)
    cuerpo = []
    for t in trazos:
        if recolorear:
            t = recolorear(t)
            if t is None:
                continue
        cuerpo.append("  " + t)
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" '
        f'width="{r.width:.0f}" height="{r.height:.0f}" '
        f'viewBox="{r.x0:.2f} {r.y0:.2f} {r.width:.2f} {r.height:.2f}" '
        f'role="img" aria-label="{titulo}">\n'
        + "\n".join(cuerpo)
        + "\n</svg>\n"
    )
    destino.write_text(svg, encoding="utf-8")
    print(f"  {destino.name:32} {len(cuerpo):2} trazos  {r.width:.0f}x{r.height:.0f}  {destino.stat().st_size / 1024:.1f} KB")


def a_web(trazo):
    """Version para pantalla.

    El arte del rotulista lleva el filete blanco HORNEADO: unas formas blancas
    debajo de las letras, con un grosor fijo pensado para un rotulo de metros.
    A 40 px de cabecera ese filete mide 0,27 px -> el navegador no puede pintarlo
    y lo reparte en gris irregular por los bordes (se ve como si las letras
    tuvieran ampollas y como si el recorte estuviera mal hecho). Encima, en
    "pinturas" el mismo filete queda proporcionalmente gordo, asi que las dos
    palabras salen con contornos distintos.

    Se probo a reponerlo como TRAZO con `vector-effect="non-scaling-stroke"`, pero
    con `paint-order="stroke"` el relleno tapa la mitad interior del trazo: de 1,1 px
    solo quedaban 0,55 px a la vista. Otra vez por debajo del pixel -> borde gris y
    tembloroso, "sin pulso". Subirlo a 2,2 px si se ve solido, pero a 40 px de alto
    ese contorno queda mucho mas gordo que el pelo del arte original y el logo
    empieza a parecer una pegatina.

    Decision: para pantalla NO va filete. Las letras solidas tienen el borde mas
    firme posible (negro contra rojo, sin nada intermedio que pueda romperse), y
    ademas asi el logo de la cabecera y el del pie son coherentes: ninguno lleva
    contorno. El filete se conserva en `euronova-arte-original.svg` para imprenta,
    que es donde el pelo del rotulista si tiene sitio para verse.
    """
    fill = re.search(r'fill="(#[0-9a-fA-F]{6})"', trazo)
    if not fill:
        return trazo
    color = fill.group(1).lower()
    if color == BLANCO:
        return None  # el filete horneado se va
    return trazo  # negro y azul se quedan tal cual


def a_blanco(trazo):
    """Version para fondos oscuros: letras en blanco, sin el contorno claro."""
    fill = re.search(r'fill="(#[0-9a-fA-F]{6})"', trazo)
    if not fill:
        return trazo
    color = fill.group(1).lower()
    if color == BLANCO:
        return None  # el contorno blanco sobraba: estaba para separar del rojo
    if color in NEGRO:
        return trazo.replace(f'fill="{color}"', f'fill="{BLANCO}"').replace(
            f'stroke="{color}"', f'stroke="{BLANCO}"'
        )
    return trazo  # el azul de la llama se queda


def puntos_de_trazo(d_attr, pasos=28):
    """El trazo convertido en lista de puntos (coordenadas de PAGINA).

    Las curvas se parten en segmentos rectos para poder rellenar la silueta.
    """
    puntos = []
    x = y = 0.0
    for cmd, args in re.findall(r"([MLHVCZ])([^MLHVCZ]*)", d_attr):
        n = [float(v) for v in re.findall(r"-?\d*\.?\d+(?:[eE][-+]?\d+)?", args)]
        if cmd in "ML":
            for i in range(0, len(n) - 1, 2):
                x, y = n[i], n[i + 1]
                puntos.append((x, y))
        elif cmd == "H":
            for v in n:
                x = v
                puntos.append((x, y))
        elif cmd == "V":
            for v in n:
                y = v
                puntos.append((x, y))
        elif cmd == "C":
            for i in range(0, len(n) - 5, 6):
                x1, y1, x2, y2, x3, y3 = n[i:i + 6]
                x0, y0 = x, y
                for k in range(1, pasos + 1):
                    t = k / pasos
                    u = 1 - t
                    puntos.append((
                        u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3,
                        u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3,
                    ))
                x, y = x3, y3
    return [(px, ALTO_PAGINA - py) for px, py in puntos]


def iconos(trazos_e):
    """Favicon e icono de iOS: la E caracteristica sobre el rojo de marca.

    La E se rellena a partir de su vector: rasterizar el recorte del PDF no vale,
    porque en esa zona tambien caen el recuadro blanco del rotulo y el palo de la
    'u' siguiente, que se solapa con el brazo de la E.
    """
    from PIL import Image, ImageDraw

    destino = RAIZ / "public" / "assets"

    # --- icon.svg: nitido a cualquier tamano ---
    lado, margen = 64, 11
    hueco = lado - 2 * margen
    escala = min(hueco / ISOTIPO.width, hueco / ISOTIPO.height)
    cx, cy = (ISOTIPO.x0 + ISOTIPO.x1) / 2, (ISOTIPO.y0 + ISOTIPO.y1) / 2
    tx, ty = lado / 2 - escala * cx, lado / 2 - escala * cy
    e_blanca = [t.replace('fill="#010005"', 'fill="#ffffff"').replace(
        'fill="#1a1a18"', 'fill="#ffffff"') for t in trazos_e]
    partes = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {lado} {lado}" '
        'role="img" aria-label="Euronova">',
        f'  <rect width="{lado}" height="{lado}" rx="13" fill="{ROJO}"/>',
        f'  <g transform="translate({tx:.3f} {ty:.3f}) scale({escala:.5f})">',
    ]
    partes += ["    " + t for t in e_blanca]
    partes += ["  </g>", "</svg>", ""]
    (destino / "icon.svg").write_text("\n".join(partes), encoding="utf-8")
    print(f"  {'icon.svg':32} cuadro {ROJO} + E en blanco")

    # --- PNG: la silueta de la E, rellenada desde el vector ---
    puntos = puntos_de_trazo(re.search(r'\sd="([^"]+)"', trazos_e[0]).group(1))
    x0 = min(p[0] for p in puntos)
    x1 = max(p[0] for p in puntos)
    y0 = min(p[1] for p in puntos)
    y1 = max(p[1] for p in puntos)

    def compon(px, radio_rel, con_alpha):
        ss = 4  # se dibuja a 4x y se reduce: bordes suaves sin bibliotecas
        lienzo = px * ss
        hueco = lienzo * 0.62
        escala = min(hueco / (x1 - x0), hueco / (y1 - y0))
        ox = (lienzo - (x1 - x0) * escala) / 2 - x0 * escala
        oy = (lienzo - (y1 - y0) * escala) / 2 - y0 * escala
        silueta = Image.new("L", (lienzo, lienzo), 0)
        ImageDraw.Draw(silueta).polygon(
            [(p[0] * escala + ox, p[1] * escala + oy) for p in puntos], fill=255)

        fondo = Image.new("RGBA", (px, px), (227, 0, 15, 255))
        blanco = Image.new("RGBA", (px, px), (255, 255, 255, 255))
        fondo.paste(blanco, (0, 0), silueta.resize((px, px), Image.LANCZOS))
        if radio_rel:
            mascara = Image.new("L", (lienzo, lienzo), 0)
            ImageDraw.Draw(mascara).rounded_rectangle(
                [0, 0, lienzo - 1, lienzo - 1],
                radius=int(lienzo * radio_rel), fill=255)
            fondo.putalpha(mascara.resize((px, px), Image.LANCZOS))
        return fondo if con_alpha else fondo.convert("RGB")

    compon(128, 0.20, True).save(destino / "favicon.png")
    compon(180, 0, False).save(destino / "apple-touch-icon.png")
    print(f"  {'favicon.png':32} 128x128, esquinas redondeadas")
    print(f"  {'apple-touch-icon.png':32} 180x180, cuadrado (iOS pone su mascara)")


def main():
    global ALTO_PAGINA
    doc = fitz.open(PDF)
    pagina = doc[0]
    ALTO_PAGINA = pagina.rect.height

    svg_completo = pagina.get_svg_image(text_as_path=True)
    trazos = re.findall(r"<path[^>]*?/>", svg_completo, re.S)
    print(f"PDF oficial: {len(trazos)} trazos vectoriales\n")

    def dentro(region):
        """Trazos cuyo CENTRO cae en la region (los puntos de control de las
        curvas inflan el bbox, asi que exigir contencion estricta perderia piezas)."""
        r = fitz.Rect(region)
        salida = []
        for t in trazos:
            d = re.search(r'\sd="([^"]+)"', t)
            if d:
                b = bbox_de_trazo(d.group(1))
                if r.contains(fitz.Point((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2)):
                    salida.append(t)
        return salida

    SALIDA.mkdir(parents=True, exist_ok=True)
    escribir_svg(SALIDA / "euronova.svg", dentro(LOCKUP), LOCKUP,
                 recolorear=a_web, titulo="Pinturas Euronova")
    # El arte tal cual viene del rotulista, por si hace falta para imprenta.
    escribir_svg(SALIDA / "euronova-arte-original.svg", dentro(LOCKUP), LOCKUP,
                 titulo="Pinturas Euronova")
    escribir_svg(SALIDA / "euronova-blanco.svg", dentro(LOCKUP), LOCKUP,
                 recolorear=a_blanco, titulo="Pinturas Euronova")
    escribir_svg(SALIDA / "rotulo.svg", dentro(ROTULO), ROTULO,
                 margen=0, titulo="Rotulo de la tienda: Euronova, tienda de pinturas")
    escribir_svg(SALIDA / "sello-tienda-de-pinturas.svg", dentro(SELLO), SELLO,
                 margen=0, titulo="Tienda de pinturas")
    escribir_svg(SALIDA / "isotipo-e.svg", dentro(ISOTIPO), ISOTIPO,
                 titulo="Euronova")

    print("\nIconos (la E del rotulo sobre el rojo de marca):")
    iconos(dentro(ISOTIPO))


if __name__ == "__main__":
    main()
