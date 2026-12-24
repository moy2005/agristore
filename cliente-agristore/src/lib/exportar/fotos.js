// Fotos chicas y con esquinas redondas para el PDF y el Excel

import { fotoDe } from '../fotos';

const LADO = 96;
const hechas = new Map();

const achicar = (url) =>
  new Promise((resolver) => {
    const foto = new Image();
    foto.crossOrigin = 'anonymous';
    foto.onload = () => {
      const lienzo = Object.assign(document.createElement('canvas'), { width: LADO, height: LADO });
      const c = lienzo.getContext('2d');
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, LADO, LADO);
      c.roundRect(0, 0, LADO, LADO, 20);
      c.clip();
      const escala = LADO / Math.min(foto.naturalWidth, foto.naturalHeight);
      const [ancho, alto] = [foto.naturalWidth * escala, foto.naturalHeight * escala];
      c.imageSmoothingQuality = 'high';
      c.drawImage(foto, (LADO - ancho) / 2, (LADO - alto) / 2, ancho, alto);
      resolver(lienzo.toDataURL('image/jpeg', 0.86));
    };
    // Sin su foto, el producto sale igual
    foto.onerror = () => resolver(null);
    foto.src = fotoDe(url, 320);
  });

// { [dirección de la foto]: 'data:image/jpeg;base64,…' }
export async function prepararFotos(productos) {
  const urls = [...new Set(productos.map((p) => p.imagen).filter(Boolean))];
  urls.forEach((url) => hechas.has(url) || hechas.set(url, achicar(url)));
  return Object.fromEntries(await Promise.all(urls.map(async (url) => [url, await hechas.get(url)])));
}
