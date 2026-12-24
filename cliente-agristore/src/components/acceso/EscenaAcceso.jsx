import { useRef } from 'react';
import FRAGMENTO from '../../lib/escena/acceso.glsl?raw';
import { useEscena } from '../../lib/escena/useEscena';

const FRANJA = window.matchMedia('(max-width: 900px)'); // debe coincidir con acceso.css
const PIE = [0.527, 0.9585]; // donde el tallo sale de la tierra, en la foto de la plántula

// `foco`: punto de la foto que queda al centro [de lado, en franja]
const ESCENAS = {
  plantula: {
    E: 0,
    foco: [[0.5, 0.5], [0.5, 0.5]],
    texturas: [
      ['F', '/img/portada/fondo.avif'],
      ['P', '/img/portada/planta.avif', true],
      ['B', '/img/portada/lejos.avif', true],
    ],
    imagen: "url('/img/portada/planta.webp') 58% 100% / auto 86% no-repeat, url('/img/portada/fondo.webp') 60% 50% / cover",
  },
  vivero: {
    E: 1,
    foco: [[0.5, 0.5], [0.5, 0.42]],
    texturas: [
      ['F', '/img/escenas/vivero.avif'],
      ['P', '/img/escenas/vivero-mascara.webp'],
    ],
    imagen: "url('/img/escenas/vivero.webp') center / cover",
  },
  regadera: {
    E: 2,
    foco: [[0.55, 0.52], [0.5, 0.36]],
    // De dónde sale el agua, dónde cae y el asa sobre la que se mece
    puntos: { rosa: [0.4281, 0.2641], suelo: [0.4547, 0.6538], eje: [0.741, 0.1987] },
    texturas: [
      ['F', '/img/escenas/regadera.avif'],
      ['P', '/img/escenas/regadera-mascara.webp'],
    ],
    imagen: "url('/img/escenas/regadera.webp') center / cover",
  },
};

// Lado derecho de las pantallas de acceso (en celular, franja de arriba): siempre en movimiento
// y con el borde de una hoja que se mece.
function EscenaAcceso({ nombre }) {
  const raiz = useRef(null);
  const { E, foco, puntos, texturas, imagen } = ESCENAS[nombre];

  useEscena(raiz, nombre, {
    fragmento: FRAGMENTO,
    texturas,
    densidad: () => (FRANJA.matches ? 2 : 1.5),
    uniformes: () => {
      const M = FRANJA.matches ? 1 : 0;
      return { E, M, Z: M ? 1 : 1.02, pq: PIE, foco: foco[M], ...puntos };
    },
  });

  return <div ref={raiz} className="escena-acceso foto-viva" style={{ '--imagen': imagen }} aria-hidden="true" />;
}

export default EscenaAcceso;
