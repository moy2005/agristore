import api from '../api/http';

// Fotos que se suben desde el panel. Antes de subirlas se achican y se guardan en WebP: pesan menos
// y pierden los datos de la cámara (fecha, modelo, lugar donde se tomó).

export const TIPOS = 'image/jpeg,image/png,image/webp';
const MAXIMO_BYTES = 8 * 1024 * 1024;
const LADO_MAXIMO = 1600;
const CALIDAD = 0.86;

const aviso = (mensaje) => Object.assign(new Error(mensaje), { esAviso: true });

// Abre el archivo y devuelve una dirección para mostrarlo, con sus medidas. Hay que liberarla con soltar()
export async function abrirFoto(archivo) {
  if (!TIPOS.split(',').includes(archivo.type)) throw aviso('Elige una foto JPG, PNG o WebP');
  if (archivo.size > MAXIMO_BYTES) throw aviso('La foto pesa más de 8 MB. Elige una más ligera');
  const url = URL.createObjectURL(archivo);
  const imagen = new Image();
  imagen.src = url;
  try {
    await imagen.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw aviso('No pudimos abrir esa foto. Prueba con otra');
  }
  return { url, imagen, ancho: imagen.naturalWidth, alto: imagen.naturalHeight, soltar: () => URL.revokeObjectURL(url) };
}

const enBlob = (lienzo, tipo) => new Promise((listo) => lienzo.toBlob(listo, tipo, CALIDAD));

// `recorte`: la parte que se conserva, en fracciones de la foto ({ x, y, w, h }). Sin él, completa
export async function prepararFoto({ imagen, ancho, alto }, recorte = { x: 0, y: 0, w: 1, h: 1 }) {
  const w = recorte.w * ancho;
  const h = recorte.h * alto;
  const escala = Math.min(1, LADO_MAXIMO / Math.max(w, h));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.max(1, Math.round(w * escala));
  lienzo.height = Math.max(1, Math.round(h * escala));
  const ctx = lienzo.getContext('2d');
  ctx.fillStyle = '#fff'; // un PNG transparente quedaría negro si termina en JPG
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(imagen, recorte.x * ancho, recorte.y * alto, w, h, 0, 0, lienzo.width, lienzo.height);
  // Safari no escribe WebP: entrega otro formato y entonces se usa JPG
  const webp = await enBlob(lienzo, 'image/webp');
  const blob = webp?.type === 'image/webp' ? webp : await enBlob(lienzo, 'image/jpeg');
  if (!blob) throw aviso('No pudimos preparar esa foto. Prueba con otra');
  return blob;
}

// Pide permiso a nuestro servidor y sube el archivo directo a Cloudinary. Devuelve su dirección
export async function subirFoto(blob, carpeta) {
  const { data: permiso } = await api.post('/images/permission', { carpeta });
  const cuerpo = new FormData();
  Object.entries(permiso.campos).forEach(([clave, valor]) => cuerpo.append(clave, valor));
  cuerpo.append('file', blob);
  let respuesta;
  try {
    respuesta = await fetch(permiso.url, { method: 'POST', body: cuerpo });
  } catch {
    throw aviso('La foto no se subió. Revisa tu conexión e inténtalo de nuevo');
  }
  const { secure_url: url } = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok || !url) throw aviso('El servicio de imágenes no aceptó la foto. Inténtalo de nuevo');
  return url;
}
