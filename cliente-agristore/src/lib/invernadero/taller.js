// Hilo aparte que dibuja el invernadero: cada cuadro cuesta decenas de milisegundos en un celular,
// y aquí no detiene los controles ni el desplazamiento de la página.

import { dibujar } from './dibujo';

const lienzos = new Map(); // uno por cada invernadero en pantalla

self.onmessage = ({ data: { id, ancho, alto, densidad, vista, estado } }) => {
  if (!vista) {
    lienzos.delete(id);
    return;
  }
  if (!lienzos.has(id)) lienzos.set(id, new OffscreenCanvas(ancho, alto));
  const lienzo = lienzos.get(id);
  if (lienzo.width !== ancho || lienzo.height !== alto) Object.assign(lienzo, { width: ancho, height: alto });
  const c = lienzo.getContext('2d');
  c.setTransform(densidad, 0, 0, densidad, 0, 0);
  dibujar(c, vista, estado);
  const imagen = lienzo.transferToImageBitmap();
  self.postMessage({ id, imagen }, [imagen]);
};
