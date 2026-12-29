import { useEffect, useRef } from 'react';
import { sinMovimiento, suscribir } from '../movimiento';
import { animar } from './bucle';
import { crearLienzo } from './gl';

const INICIO = 2; // segundos: el cuadro que se ve sin animaciones

// Monta en `raiz` una escena dibujada con un fragmento de WebGL y la mantiene en movimiento.
//   texturas   [nombre en el fragmento, dirección, ¿premultiplicada?]
//   uniformes  (ancho, alto, proporción de la primera textura) => valores que dependen del tamaño
// `clave` distingue una escena de otra: al cambiar se vuelve a montar.
// Si el equipo no puede con ella, el contenedor queda con data-fija y el CSS pone una imagen.
export function useEscena(raiz, clave, escena) {
  const actual = useRef(escena);
  useEffect(() => {
    actual.current = escena;
  });

  useEffect(() => {
    const marco = raiz.current;
    const { fragmento, texturas, densidad: densidadMaxima = () => 1.5 } = actual.current;
    const quedarFija = () => {
      marco.dataset.fija = '';
    };
    delete marco.dataset.fija;
    const lienzo = crearLienzo(marco, fragmento);
    if (!lienzo) {
      quedarFija();
      return undefined;
    }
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
      const [W, H] = [marco.clientWidth, marco.clientHeight];
      if (!W || !H) return;
      const D = Math.min(window.devicePixelRatio || 1, densidadMaxima()) * calidad;
      lienzo.medida(W, H, D);
      if (!proporcion) return;
      lienzo.uniformes({ R: [W, H], D, ...actual.current.uniformes(W, H, proporcion) });
      pintar(INICIO);
    };
    const vigia = new ResizeObserver(ajustar);
    vigia.observe(marco);
    ajustar();

    Promise.all(texturas.map(([nombre, src, premultiplicada], i) => lienzo.textura(i, nombre, src, premultiplicada)))
      .then(([a]) => {
        if (!montada) return;
        proporcion = a;
        ajustar();
        detener = animar(marco, pintar, {
          desde: INICIO,
          // Un equipo lento baja la resolución antes que la fluidez
          alIrLento: () => {
            if (calidad <= 0.5) return;
            calidad *= 0.72;
            ajustar();
          },
        });
      })
      .catch(() => montada && quedarFija());
    const olvidar = suscribir(() => proporcion && sinMovimiento() && pintar(INICIO));

    return () => {
      montada = false;
      olvidar();
      vigia.disconnect();
      detener();
      lienzo.destruir();
    };
  }, [raiz, clave]);
}
