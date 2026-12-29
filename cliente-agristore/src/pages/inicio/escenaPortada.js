// Controla lo que se mueve en la portada. Primero se ve la imagen fija (la coloca el CSS) y,
// cuando el lienzo está listo, lo cubre con la misma composición en movimiento.

import { animar } from '../../lib/escena/bucle';
import { crearLienzo } from '../../lib/escena/gl';
import { sinMovimiento, suscribir } from '../../lib/movimiento';
import { crearEntrada, PIE, SALE } from './entrada';
import FRAGMENTO from './portada.glsl?raw';

// Composición de celular: texto arriba y planta abajo. Debe coincidir con portada.css
export const VERTICAL = '(max-width: 760px), (max-aspect-ratio: 1/1)';
const ANCLA = { ancha: [0.8, 0.815], vertical: [0.53, 0.862] };
const ESPERA_MAXIMA = 2.5; // segundos que la entrada aguarda a las imágenes
const EN_CALMA = 2.5; // desde aquí la brisa empieza a mover la planta

const VISTA = 'agristore.entrada';
export const entradaVista = () => {
  try {
    return sessionStorage.getItem(VISTA) === '1';
  } catch {
    return true; // sin almacenamiento se repetiría en cada recarga
  }
};

export function montarPortada(raiz, { conEntrada }) {
  const vertical = window.matchMedia(VERTICAL).matches;
  const marco = raiz.querySelector('.portada__escena');
  const fondo = marco.querySelector('.portada__fondo img');
  const foto = marco.querySelector('.portada__planta img');
  const fija = marco.querySelector('.portada__fija');
  const planta = () => ({ x: foto.offsetLeft, y: foto.offsetTop, lado: foto.offsetWidth });

  let lienzo = null;
  let listo = false;
  let calidad = 1;
  let desmontada = false;
  let detener = () => {};

  const ajustar = () => {
    if (!lienzo) return;
    const [ancho, alto] = [marco.clientWidth, marco.clientHeight];
    const densidad = Math.min(window.devicePixelRatio || 1, vertical ? 2 : 1.5) * calidad;
    lienzo.medida(ancho, alto, densidad);
    if (!listo) return;
    const p = planta();
    const escala = Math.max(ancho / listo.ancho, alto / listo.alto);
    lienzo.uniformes({
      R: [ancho, alto],
      D: densidad,
      pie: [p.x + PIE[0] * p.lado, p.y + PIE[1] * p.lado],
      ps: p.lado,
      K: [ancho / (listo.ancho * escala), alto / (listo.alto * escala)],
    });
  };

  const quitarLienzo = () => {
    lienzo?.destruir();
    lienzo = null;
    listo = false;
    fija.style.opacity = '';
  };

  const preparar = async () => {
    lienzo = crearLienzo(marco, FRAGMENTO);
    if (!lienzo) return;
    ajustar();
    lienzo.canvas.addEventListener('webglcontextlost', () => !desmontada && quitarLienzo());
    try {
      await Promise.all([fondo.decode(), foto.decode()]);
      const formato = foto.currentSrc.endsWith('.avif') ? 'avif' : 'webp';
      await Promise.all([
        lienzo.textura(0, 'F', fondo.currentSrc, true),
        lienzo.textura(1, 'P', foto.currentSrc, true),
        lienzo.textura(2, 'B', `/img/portada/lejos.${formato}`, true),
      ]);
      if (desmontada) return;
      listo = { ancho: fondo.naturalWidth, alto: fondo.naturalHeight };
      lienzo.uniformes({ pq: PIE, ancla: vertical ? ANCLA.vertical : ANCLA.ancha, M: vertical ? 1 : 0 });
      ajustar();
    } catch {
      if (!desmontada) quitarLienzo();
    }
  };

  const pintar = (t, visiblePlanta = 1, radio = 1) => {
    if (!listo) return;
    const diagonal = Math.hypot(marco.clientWidth, marco.clientHeight) * 1.1;
    lienzo.uniformes({ t, fp: visiblePlanta, rr: Math.max(radio * diagonal, 0.01) });
    lienzo.pinta();
    lienzo.canvas.dataset.listo = '';
  };

  // Un equipo lento baja la resolución; si ni así alcanza, se queda con la imagen fija
  const alIrLento = (ms) => {
    if (calidad > 0.5) {
      calidad *= 0.72;
      ajustar();
    } else if (ms > 45) {
      quitarLienzo();
      detener();
    }
  };

  const enCalma = (desde) => {
    detener = animar(raiz, (t) => pintar(t), { desde, alIrLento });
  };

  const entrar = () => {
    sessionStorage.setItem(VISTA, '1');
    document.documentElement.dataset.entrada = '';
    const cabecera = document.querySelector('.cabecera');
    const entrada = crearEntrada({ raiz, cabecera, vertical, planta });
    const eventos = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
    let ajuste = 0; // diferencia entre el reloj y el momento de la entrada
    let anterior = 0;
    let espera = 0;
    let prisa = false;
    let enCurso = true;

    const apurar = () => {
      prisa = true;
    };
    eventos.forEach((e) => window.addEventListener(e, apurar, { passive: true }));

    const terminar = () => {
      if (!enCurso) return;
      enCurso = false;
      eventos.forEach((e) => window.removeEventListener(e, apurar));
      entrada.limpiar();
      delete document.documentElement.dataset.entrada;
      fija.style.opacity = '';
    };

    const cuadro = (reloj) => {
      const paso = reloj - anterior;
      anterior = reloj;
      if (prisa && enCurso) ajuste += paso * 5;
      // Las hojas no se transforman hasta que la escena está lista, si es que la habrá
      if (enCurso && lienzo && !listo && reloj + ajuste > SALE && espera < ESPERA_MAXIMA) {
        espera += paso;
        ajuste = SALE - reloj;
      }
      const t = reloj + ajuste;
      if (!enCurso) {
        entrada.asentar(t);
        pintar(t);
        return;
      }
      const ver = entrada.colocar(t);
      if (listo) pintar(t, ver.planta, ver.escena);
      else fija.style.opacity = ver.escena;
      if (ver.termino) terminar();
    };

    const quitarAviso = suscribir(() => sinMovimiento() && terminar());
    const parar = animar(raiz, cuadro, { alIrLento });
    const vigia = new ResizeObserver(() => enCurso && entrada.medir());
    vigia.observe(raiz);
    detener = () => {
      parar();
      quitarAviso();
      vigia.disconnect();
      terminar();
    };
  };

  const vigia = new ResizeObserver(ajustar);
  vigia.observe(marco);

  if (!conEntrada) delete document.documentElement.dataset.entrada;
  if (conEntrada) {
    preparar();
    entrar();
  } else if (!sinMovimiento()) {
    preparar().then(() => !desmontada && lienzo && enCalma(EN_CALMA));
  }

  // Si se vuelven a activar las animaciones desde el pie, la escena arranca
  const olvidar = suscribir(() => {
    if (!sinMovimiento() && !lienzo && !desmontada) preparar().then(() => !desmontada && lienzo && enCalma(EN_CALMA));
  });

  return () => {
    desmontada = true;
    olvidar();
    vigia.disconnect();
    detener();
    quitarLienzo();
  };
}
