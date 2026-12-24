import { useRef } from 'react';
import { useEscena } from './useEscena';
import FRAGMENTO from './viva.glsl?raw';

// Fotografía con brisa. Carga /img/escenas/<nombre>.avif, su máscara y, si `capa`, la planta
// recortada. `encuadre(ancho)` devuelve { an, x, y, bruma, fza, borde }:
//   an ancho de la foto respecto al lienzo · x punto de la foto que queda al centro
//   y dónde cae su borde inferior · bruma y fza intensidad · borde curva de hoja abajo
function FotoViva({ nombre, capa = false, encuadre, className }) {
  const raiz = useRef(null);
  const base = `/img/escenas/${nombre}`;

  useEscena(raiz, base, {
    fragmento: FRAGMENTO,
    texturas: [['F', `${base}.avif`], ['P', `${base}-mascara.webp`], ...(capa ? [['C', `${base}-capa.avif`, true]] : [])],
    uniformes: (W, H, A) => {
      const { an, x = 0.5, y = 1, bruma = 1, fza = 1, borde = 0 } = encuadre(W, H);
      const ancho = W * an;
      return { des: [W / 2 - ancho * x, H * y - ancho / A], an: ancho, A, bruma, fza, borde, capa: capa ? 1 : 0 };
    },
  });

  // Sin WebGL o sin AVIF queda la foto quieta (base.css)
  const quieta = `${capa ? `url(${base}-capa.webp), ` : ''}url(${base}.webp)`;
  return <div ref={raiz} className={`foto-viva ${className ?? ''}`} style={{ '--foto': quieta }} aria-hidden="true" />;
}

export default FotoViva;
