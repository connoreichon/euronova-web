import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Devuelve la ruta de un recurso de /public respetando el `base` de Astro y
// añadiéndole una VERSIÓN sacada del contenido del propio archivo.
//
//   asset('/assets/marca/euronova.svg')  ->  '/assets/marca/euronova.svg?v=1a2b3c4d'
//
// Por qué la versión: `public/_headers` cachea `/assets/*` una hora. Cuando se
// reemplaza una imagen MANTENIENDO EL NOMBRE (el logo, el favicon, la fachada del
// probador...), el navegador sigue enseñando la vieja hasta que caduca — y el
// cliente cree que no se ha cambiado nada. Antes esto se parcheaba a mano con un
// `?v=2` escrito en el src, que había que acordarse de subir en cada cambio; se
// olvidó y volvió a pasar. Ahora la versión es el hash del archivo: cambia sola
// cuando cambia el contenido, y solo entonces.
//
// Se calcula en tiempo de compilación (esto nunca viaja al navegador).

const versiones = new Map<string, string>();

const version = (ruta: string): string => {
  const guardada = versiones.get(ruta);
  if (guardada !== undefined) return guardada;
  let v = '';
  try {
    const datos = readFileSync(join(process.cwd(), 'public', ruta));
    v = createHash('sha1').update(datos).digest('hex').slice(0, 8);
  } catch {
    // Si el archivo no está (rutas que no son de /public, enlaces internos...),
    // se sirve tal cual: la versión es una mejora, nunca un requisito.
    v = '';
  }
  versiones.set(ruta, v);
  return v;
};

export const asset = (path: string): string => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const [ruta, consulta] = path.replace(/^\//, '').split('?');
  const v = version(ruta);
  const cola = [consulta, v && `v=${v}`].filter(Boolean).join('&');
  return `${base}/${ruta}${cola ? `?${cola}` : ''}`;
};
