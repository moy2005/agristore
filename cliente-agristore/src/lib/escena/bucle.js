// Bucle de animación que no gasta de más: se detiene fuera de la pantalla, en una pestaña
// oculta y cuando la persona pide menos movimiento. Si el equipo va lento, avisa.

import { sinMovimiento, suscribir } from '../movimiento';

const LENTO_MS = 24;
const CUADROS_DE_MUESTRA = 45;

// cuadro(t): recibe los segundos de animación acumulados. alIrLento(ms): el equipo no alcanza.
export function animar(elemento, cuadro, { desde = 0, alIrLento } = {}) {
  let t = desde;
  let anterior = 0;
  let pedido = 0;
  let visible = true;
  let media = 16;
  let muestras = 0;

  const paso = (ahora) => {
    const ms = anterior ? ahora - anterior : 16;
    anterior = ahora;
    // Un tirón (por ejemplo, al volver de otra pestaña) no debe saltarse la animación
    t += Math.min(ms, 50) / 1000;
    if (ms < 250) {
      media += (ms - media) * 0.06;
      muestras += 1;
    }
    if (muestras > CUADROS_DE_MUESTRA && media > LENTO_MS) {
      muestras = 0;
      alIrLento?.(media);
    }
    pedido = requestAnimationFrame(paso);
    cuadro(t);
  };

  const revisar = () => {
    const activo = visible && !document.hidden && !sinMovimiento();
    if (activo && !pedido) {
      anterior = 0;
      pedido = requestAnimationFrame(paso);
    } else if (!activo && pedido) {
      cancelAnimationFrame(pedido);
      pedido = 0;
    }
  };

  const observador = new IntersectionObserver(([entrada]) => {
    visible = entrada.isIntersecting;
    revisar();
  });
  observador.observe(elemento);
  document.addEventListener('visibilitychange', revisar);
  const olvidar = suscribir(revisar);
  revisar();

  return () => {
    observador.disconnect();
    document.removeEventListener('visibilitychange', revisar);
    olvidar();
    cancelAnimationFrame(pedido);
    pedido = 0;
  };
}
