import { useEffect, useRef } from 'react';
import { sinMovimiento, suscribir } from '../movimiento';
import { animar } from './bucle';
import { crearLienzo } from './gl';
import FRAGMENTO from './viva.glsl?raw';

// Fotografía con brisa. Carga /img/escenas/<nombre>.webp, su máscara y, si `capa`, la planta
// recortada. `encuadre(ancho)` devuelve { an, x, y, bruma, fza, borde }:
//   an ancho de la foto respecto al lienzo · x punto de la foto que queda al centro
//   y dónde cae su borde inferior · bruma y fza intensidad · borde curva de hoja abajo
function FotoViva({ nombre, capa = false, encuadre, className }) {
  const raiz = useRef(null);
  const actual = useRef(encuadre);

  useEffect(() => {
    const marco = raiz.current;
    const lienzo = crearLienzo(marco, FRAGMENTO);
    if (!lienzo) return undefined;
    let montada = true;
    let proporcion = 0;
    let calidad = 1;
    let detener = () => {};
    const pintar = (t) => {
      lienzo.uniformes({ t: t + 20 });
      lienzo.pinta();
      lienzo.canvas.dataset.listo = '';
    };

    const ajustar = () => {
      if (!proporcion) return;
      const [W, H] = [marco.clientWidth, marco.clientHeight];
      const { an, x = 0.5, y = 1, bruma = 1, fza = 1, borde = 0 } = actual.current(W, H);
      const densidad = Math.min(window.devicePixelRatio || 1, 1.5) * calidad;
      const ancho = W * an;
      lienzo.medida(W, H, densidad);
      lienzo.uniformes({
        R: [W, H],
        des: [W / 2 - ancho * x, H * y - ancho / proporcion],
        D: densidad,
        an: ancho,
        A: proporcion,
        bruma,
        fza,
        borde,
        capa: capa ? 1 : 0,
      });
      pintar(2);
    };
    const vigia = new ResizeObserver(ajustar);
    vigia.observe(marco);

    const base = `/img/escenas/${nombre}`;
    Promise.all([
      lienzo.textura(0, 'F', `${base}.webp`),
      lienzo.textura(1, 'P', `${base}-mascara.png`),
      capa && lienzo.textura(2, 'C', `${base}-capa.webp`, true),
    ])
      .then(([a]) => {
        if (!montada) return;
        proporcion = a;
        ajustar();
        detener = animar(marco, pintar, {
          desde: 2,
          alIrLento: () => {
            if (calidad <= 0.5) return;
            calidad *= 0.72;
            ajustar();
          },
        });
      })
      .catch(() => {}); // sin la foto queda el fondo de color
    const olvidar = suscribir(() => proporcion && sinMovimiento() && pintar(2));

    return () => {
      montada = false;
      olvidar();
      vigia.disconnect();
      detener();
      lienzo.destruir();
    };
  }, [nombre, capa]);

  return <div ref={raiz} className={`foto-viva ${className ?? ''}`} aria-hidden="true" />;
}

export default FotoViva;
