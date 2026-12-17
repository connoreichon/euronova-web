# Cambiar datos del cliente — Pinturas Euronova

Todos los textos y datos viven en **`src/data/site.ts`**. Edita ese archivo y la
web entera se actualiza. No hace falta tocar componentes.

## ⚠️ PENDIENTES antes de publicar (confirmar con el cliente)

| Dato | Dónde | Estado |
| --- | --- | --- |
| **WhatsApp** | `site.whatsapp` | 🟠 Ficticio. El real, PENDIENTE de que lo autorice la tienda (no escribirlo en el repo: es público). |
| Mensaje prerelleno | `site.whatsappMensaje` | 🟢 "Hola, me gustaría hacer una consulta." |
| **Dirección del local** | `site.direccion` | 🟡 Street View apunta a **Camino de Coín esquina C/ Yedra**; el registro dice C/ Río Corbones 8 (parece solo administrativa). Confirmar y ajustar el texto. |
| Mapa embebido | `site.mapsEmbed` | 🟢 Activo apuntando a la **ficha de Google del negocio** (búsqueda por nombre). Cuando se confirme la dirección exacta se puede sustituir por el embed oficial de esa ubicación (Google Maps → Compartir → Insertar mapa → copiar el `src`). |
| Sábados | `site.horario` | 🟡 "Consultar por teléfono" hasta que el cliente confirme. |
| Email | `site.email` | 🟡 `info@euronova.es` — el dominio euronova.es está caído: comprobar que el buzón sigue vivo. |
| Reparto local | `servicios` (04) | 🟡 Confirmar si reparte y en qué zona; si no, borrar el servicio 04. |
| Año de apertura | `site.fundadoEn` | 🟡 Puesto 2003 para cuadrar "+20 años". Confirmar. |
| Logos de marcas | `public/assets/marcas/` | 🟡 Son los oficiales de bupisa.com y rugoplast.com. Confirmar conformidad de las marcas (uso habitual de distribuidor, mejor por escrito). |
| Logotipo Euronova | `public/assets/marca/` | 🟢 Imagen REAL del rótulo (facilitada por el propietario, fondo eliminado por croma). Sin fuentes comerciales que licenciar. |

## Cambios rápidos

- **Teléfono**: `site.telefono` (visible) y `site.telefonoLink` (enlace `tel:`).
- **Horario**: lista `site.horario` (día + horas; `cerrado: true` lo atenúa).
- **Categorías de producto**: lista `categorias` (nombre, descripción, textura).
- **Colores del panel de tintometría**: lista `coloresTinto`.
- **Servicios**: lista `servicios`.
- **Marcas**: lista `marcas` (logo, claim, web, tema claro/oscuro).

## Dominio propio

La web está preparada para GitHub Pages en
`https://connoreichon.github.io/euronova-web/`. Si el cliente recupera
`pinturaseuronova.com` (el dominio está caído), en `astro.config.mjs` cambiar:

```js
site: 'https://pinturaseuronova.com',
base: '/',
```

y configurar el dominio personalizado en Settings → Pages del repo.
