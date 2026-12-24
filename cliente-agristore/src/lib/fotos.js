// La misma foto en varios anchos, para que el navegador descargue solo la que necesita.
// - Las del catálogo inicial tienen copias en /img/<carpeta>/320, /640 y /compartir.
// - Las que se suben desde el panel las achica Cloudinary con el ancho escrito en la dirección.

const LOCAL = /^\/img\/(productos|categorias)\/([\w-]+\.webp)$/;
const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?!.*\bw_\d)(.+)$/;
const ANCHOS = [320, 640];
const COMPLETA = 900;

export function fotoDe(src, ancho) {
  if (LOCAL.test(src)) return ancho > ANCHOS.at(-1) ? src : src.replace(LOCAL, `/img/$1/${ANCHOS.find((a) => a >= ancho)}/$2`);
  return src?.replace(CLOUDINARY, `$1c_limit,w_${ancho},q_auto,f_auto/$2`);
}

// Para la vista previa al compartir un enlace: JPG cuadrado, que aceptan todas las aplicaciones
export const LADO_COMPARTIR = 600;
export const fotoParaCompartir = (src) =>
  LOCAL.test(src)
    ? src.replace(LOCAL, '/img/$1/compartir/$2').replace(/webp$/, 'jpg')
    : src?.replace(CLOUDINARY, `$1c_fill,w_${LADO_COMPARTIR},h_${LADO_COMPARTIR},q_auto,f_jpg/$2`);

// undefined si la dirección es de otro lado: solo existe en un tamaño
export function fotosDe(src) {
  if (LOCAL.test(src)) return [...ANCHOS, COMPLETA].map((a) => `${fotoDe(src, a)} ${a}w`).join(', ');
  if (CLOUDINARY.test(src)) return [...ANCHOS, 1000, 1600].map((a) => `${fotoDe(src, a)} ${a}w`).join(', ');
  return undefined;
}
