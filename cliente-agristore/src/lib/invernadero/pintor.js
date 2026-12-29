// Pinta el invernadero en un lienzo de la página sin detenerla: el dibujo se hace en taller.js.
// En navegadores que no pueden, se dibuja aquí mismo.
//
//   const pintor = crearPintor(canvas, alTardar)
//   pintor.pinta({ W, H, VX, HO, FO }, densidad, estado)
//   pintor.cerrar()
//
// alTardar(ms): lo que tarda cada cuadro, cuando es demasiado para verse fluido.

const LENTO_MS = 40;
const CUADROS_DE_MUESTRA = 20;

const conTaller = () => {
  try {
    return typeof Worker === 'function' && 'transferToImageBitmap' in OffscreenCanvas.prototype && Boolean(new OffscreenCanvas(1, 1).getContext('2d'));
  } catch {
    return false;
  }
};

const enEspera = new Map(); // id del lienzo → qué hacer con su cuadro terminado
let taller;
let ultimo = 0;
const abrirTaller = () => {
  if (!taller) {
    taller = new Worker(new URL('./taller.js', import.meta.url), { type: 'module' });
    taller.onmessage = ({ data }) => (enEspera.get(data.id) ?? (() => data.imagen.close()))(data.imagen);
  }
  return taller;
};

const pixeles = (vista, densidad) => ({ ancho: Math.max(1, Math.round(vista.W * densidad)), alto: Math.max(1, Math.round(vista.H * densidad)) });

function pintorEnTaller(canvas, alTardar) {
  const salida = canvas.getContext('bitmaprenderer');
  const hilo = abrirTaller();
  const id = (ultimo += 1);
  let siguiente = null; // el cuadro más nuevo que llegó mientras se dibujaba otro
  let inicio = 0;
  let media = 0;
  let muestras = 0;

  const mandar = (pedido) => {
    inicio = performance.now();
    hilo.postMessage(pedido);
  };
  enEspera.set(id, (imagen) => {
    const ms = performance.now() - inicio;
    inicio = 0;
    salida.transferFromImageBitmap(imagen);
    media += (ms - media) * 0.1;
    muestras += 1;
    if (muestras > CUADROS_DE_MUESTRA && media > LENTO_MS) {
      muestras = 0;
      alTardar(media);
    }
    if (siguiente) mandar(siguiente);
    siguiente = null;
  });

  return {
    pinta(vista, densidad, estado) {
      const pedido = { id, ...pixeles(vista, densidad), densidad, vista, estado };
      if (inicio) siguiente = pedido;
      else mandar(pedido);
    },
    cerrar() {
      enEspera.delete(id);
      hilo.postMessage({ id });
    },
  };
}

function pintorAqui(canvas) {
  const c = canvas.getContext('2d');
  const dibujo = import('./dibujo');
  let vigente = 0;
  return {
    async pinta(vista, densidad, estado) {
      const turno = (vigente += 1);
      const { dibujar } = await dibujo;
      if (turno !== vigente) return;
      const { ancho, alto } = pixeles(vista, densidad);
      if (canvas.width !== ancho || canvas.height !== alto) Object.assign(canvas, { width: ancho, height: alto });
      c.setTransform(densidad, 0, 0, densidad, 0, 0);
      dibujar(c, vista, estado);
    },
    cerrar() {
      vigente += 1;
    },
  };
}

export const crearPintor = (canvas, alTardar) => (conTaller() ? pintorEnTaller(canvas, alTardar) : pintorAqui(canvas));
