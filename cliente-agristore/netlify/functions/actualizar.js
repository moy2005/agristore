// Vuelve a publicar la tienda si cambió el catálogo o algún texto, para que los buscadores vean lo mismo
// que las personas. Quien entra a la tienda siempre ve los datos del momento, sin esperar a esto.
//
// Tres veces por semana y no a diario: en el plan gratuito de Netlify cada publicación gasta créditos.
// Necesita la variable AVISO_PUBLICAR (el build hook del sitio). Sin ella no hace nada.
import { huellaDelCatalogo } from '../../publicar/huella.js';

const ESPERA_MS = 20_000;

export default async function actualizar() {
  const { URL: sitio, AVISO_PUBLICAR: aviso } = process.env;
  if (!aviso) return console.log('Falta AVISO_PUBLICAR: no se publica nada');

  const pedir = (ruta) => fetch(sitio + ruta, { signal: AbortSignal.timeout(ESPERA_MS) });
  const publicado = await pedir('/catalogo.txt').then((r) => (r.ok ? r.text() : ''));
  if (publicado.trim() === (await huellaDelCatalogo(pedir))) return console.log('Sin cambios desde la última publicación');

  const respuesta = await fetch(`${aviso}?trigger_title=${encodeURIComponent('Cambios en el catálogo')}`, { method: 'POST' });
  if (!respuesta.ok) throw new Error(`Netlify no aceptó la publicación: ${respuesta.status}`);
  return console.log('Hay cambios: se pidió una publicación nueva');
}

// Lunes, miércoles y viernes a las 3 de la mañana, hora del centro de México
export const config = { schedule: '0 9 * * 1,3,5' };
