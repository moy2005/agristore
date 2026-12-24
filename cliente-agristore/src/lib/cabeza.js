// Lo que leen los buscadores y las vistas previas al compartir: título, descripción, dirección
// principal e imagen. Las mismas etiquetas se escriben en el HTML al publicar (publicar/) y se
// cambian aquí al navegar. Van marcadas con data-cabeza para poder reemplazarlas.
import { SITIO } from '../config/env.js';

const NOMBRE = 'AgriStore';
const IMAGEN = { src: '/img/compartir/agristore.jpg', ancho: 1200, alto: 630, alt: 'Plántula verde junto al logotipo de AgriStore' };
const LARGO_DESCRIPCION = 155; // lo que suele mostrar un buscador

export const absoluta = (ruta) => (/^https?:\/\//.test(ruta) ? ruta : SITIO + ruta);

export const tituloCompleto = (titulo) => (titulo.includes(NOMBRE) ? titulo : `${titulo} | ${NOMBRE}`);

// Primera parte de un texto largo, sin cortar palabras
export function resumir(texto) {
  const limpio = texto.replace(/\s+/g, ' ').trim();
  if (limpio.length <= LARGO_DESCRIPCION) return limpio;
  const corte = limpio.slice(0, LARGO_DESCRIPCION);
  return `${corte.slice(0, corte.lastIndexOf(' ')).replace(/[.,;:]$/, '')}…`;
}

/**
 * Etiquetas de una página: [nombre, atributos].
 * - ruta: su dirección principal, para que las variantes no cuenten como páginas repetidas
 * - sinIndexar: no debe salir en buscadores (sesión, carrito, errores, búsquedas)
 */
export function etiquetas({ titulo, descripcion, ruta, imagen = IMAGEN, sinIndexar }) {
  if (sinIndexar) return [['meta', { name: 'robots', content: 'noindex' }]];
  const completo = tituloCompleto(titulo);
  const direccion = ruta && SITIO && absoluta(ruta);
  const og = (property, content) => content && ['meta', { property: `og:${property}`, content: String(content) }];
  return [
    descripcion && ['meta', { name: 'description', content: descripcion }],
    direccion && ['link', { rel: 'canonical', href: direccion }],
    og('type', 'website'),
    og('site_name', NOMBRE),
    og('locale', 'es_MX'),
    og('title', completo),
    og('description', descripcion),
    og('url', direccion),
    og('image', absoluta(imagen.src)),
    og('image:width', imagen.ancho),
    og('image:height', imagen.alto),
    og('image:alt', imagen.alt),
    ['meta', { name: 'twitter:card', content: imagen.ancho > imagen.alto ? 'summary_large_image' : 'summary' }],
  ].filter(Boolean);
}

export function ponerCabeza(cabeza) {
  document.title = tituloCompleto(cabeza.titulo);
  document.head.querySelectorAll('[data-cabeza]').forEach((e) => e.remove());
  document.head.append(
    ...etiquetas(cabeza).map(([nombre, atributos]) => {
      const elemento = document.createElement(nombre);
      for (const [clave, valor] of Object.entries(atributos)) elemento.setAttribute(clave, valor);
      elemento.dataset.cabeza = '';
      return elemento;
    }),
  );
}
