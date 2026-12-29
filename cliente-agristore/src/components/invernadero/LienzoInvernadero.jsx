import { useEffect, useRef } from 'react';
import { animar } from '../../lib/escena/bucle';
import { crearPintor } from '../../lib/invernadero/pintor';
import { sinMovimiento, suscribir } from '../../lib/movimiento';

const CUADRO_S = 1 / 40; // basta para una ilustración y descansa la batería
const CERCA = '400px'; // el primer cuadro se pide un poco antes de llegar a él

// Lienzo del invernadero.
//   vista(ancho, alto): { VX, HO, FO }, dónde queda el invernadero
//   escena(t, dt): estado que se dibuja; con t = null pide el estado final, sin movimiento
//   alDibujar(t): avisa después de cada cuadro
//   fijo: se dibuja una vez, sin movimiento (equipo sin conexión)
//   control: ref que recibe una función para redibujar cuando no hay animación
function LienzoInvernadero({ vista, escena, alDibujar, fijo = false, control, ...props }) {
  const lienzo = useRef(null);
  const actual = useRef({ vista, escena, alDibujar });

  useEffect(() => {
    actual.current = { vista, escena, alDibujar };
  });

  useEffect(() => {
    const canvas = lienzo.current;
    let medidas;
    let calidad = 1;
    let previo = 0;

    const pintar = (t, dt) => {
      if (!medidas?.W || !medidas.H) return; // todavía sin tamaño
      const { W, H, densidad } = medidas;
      pintor.pinta({ W, H, ...actual.current.vista(W, H) }, densidad, actual.current.escena(t, dt));
      actual.current.alDibujar?.(t);
    };
    const pintarFijo = () => pintar(null, 0);
    const quieto = () => fijo || sinMovimiento();

    const ajustar = () => {
      medidas = { W: canvas.clientWidth, H: canvas.clientHeight, densidad: Math.min(window.devicePixelRatio || 1, 2) * calidad };
      if (quieto()) pintarFijo();
      else pintar(previo, 0);
    };
    // Un equipo lento baja la resolución antes que la fluidez
    const alIrLento = () => {
      if (calidad <= 0.5) return;
      calidad *= 0.72;
      ajustar();
    };
    const pintor = crearPintor(canvas, alIrLento);
    const vigia = new ResizeObserver(ajustar);
    let detener;
    const empezar = () => {
      vigia.observe(canvas);
      if (fijo) return;
      detener = animar(
        canvas,
        (t) => {
          if (t - previo < CUADRO_S) return;
          pintar(t, t - previo);
          previo = t;
        },
        { alIrLento },
      );
    };
    const cerca = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return;
        cerca.disconnect();
        empezar();
      },
      { rootMargin: CERCA },
    );
    cerca.observe(canvas);
    const olvidar = suscribir(() => quieto() && pintarFijo());
    if (control) control.current = () => quieto() && pintarFijo();

    return () => {
      cerca.disconnect();
      vigia.disconnect();
      detener?.();
      pintor.cerrar();
      olvidar();
    };
  }, [control, fijo]);

  return <canvas ref={lienzo} aria-hidden="true" {...props} />;
}

export default LienzoInvernadero;
