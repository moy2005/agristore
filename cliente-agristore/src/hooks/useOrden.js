import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { sinMovimiento } from '../lib/movimiento';

const MARGEN = 70; // cerca del borde de la pantalla, la página se desplaza sola
const ESPERA_TECLADO = 600;

const mover = (lista, desde, hasta) => {
  const nueva = [...lista];
  nueva.splice(hasta, 0, ...nueva.splice(desde, 1));
  return nueva;
};

const centro = (e) => ({ x: e.offsetLeft + e.offsetWidth / 2, y: e.offsetTop + e.offsetHeight / 2 });

// Lista que se ordena arrastrando o con las flechas del teclado.
//
//   const { ordenados, lista, asa, arrastrando, dicho } = useOrden(elementos, (x) => x._id, guardar)
//   <ul ref={lista}> <li data-orden={id}> <button {...asa(id, nombre)}>
//
// `guardar(ids)` puede devolver una promesa; si falla, la lista vuelve a como estaba.
// `rejilla`: los elementos van en varias columnas del mismo tamaño (las fotos).
export function useOrden(elementos, idDe, guardar, { rejilla = false } = {}) {
  const [ids, setIds] = useState(null); // orden en pantalla mientras no es el guardado
  const [arrastrando, setArrastrando] = useState(null);
  const [dicho, setDicho] = useState(''); // para lectores de pantalla
  const lista = useRef(null);
  const gesto = useRef(null);
  const antes = useRef(null); // dónde estaba cada elemento antes de cambiar de lugar
  const pendiente = useRef(null); // cambio hecho con el teclado, aún sin guardar

  const porId = new Map(elementos.map((e) => [idDe(e), e]));
  // Si mientras tanto llegó o se quitó algo, se respeta
  const enPantalla = ids ? [...ids.filter((id) => porId.has(id)), ...[...porId.keys()].filter((id) => !ids.includes(id))] : [...porId.keys()];
  const orden = useRef(enPantalla);
  const alGuardar = useRef(guardar);
  useLayoutEffect(() => {
    orden.current = enPantalla;
    alGuardar.current = guardar;
  });

  const casillas = () => [...lista.current.querySelectorAll('[data-orden]')];

  const acomodar = useCallback((nuevos) => {
    antes.current = new Map([...lista.current.querySelectorAll('[data-orden]')].map((e) => [e.dataset.orden, { x: e.offsetLeft, y: e.offsetTop }]));
    orden.current = nuevos;
    setIds(nuevos);
  }, []);

  const confirmar = useCallback(async (nuevos) => {
    pendiente.current = null;
    try {
      await alGuardar.current(nuevos);
    } catch {
      // Quien guarda ya avisó: aquí solo se regresa a lo guardado
    }
    if (!gesto.current && !pendiente.current) setIds(null);
  }, []);

  // Los que cambiaron de lugar se deslizan hasta él; el que se arrastra sigue al puntero
  useLayoutEffect(() => {
    if (!antes.current) return;
    for (const e of casillas()) {
      const previo = antes.current.get(e.dataset.orden);
      if (!previo || e.dataset.orden === gesto.current?.id) continue;
      const dx = previo.x - e.offsetLeft;
      const dy = previo.y - e.offsetTop;
      if ((dx || dy) && !sinMovimiento()) e.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    }
    antes.current = null;
    gesto.current?.seguir();
  });

  useEffect(
    () => () => {
      gesto.current?.quitar();
      if (pendiente.current) {
        clearTimeout(pendiente.current.reloj);
        alGuardar.current(pendiente.current.ids);
      }
    },
    [],
  );

  const alBajar = (id) => (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const asa = e.currentTarget;
    const elemento = asa.closest('[data-orden]') ?? asa;
    const caja = elemento.getBoundingClientRect();
    const agarre = { x: e.clientX - caja.left, y: e.clientY - caja.top };
    const puntero = { x: e.clientX, y: e.clientY };
    const inicial = orden.current;
    const g = { id, cuadro: 0 };
    gesto.current = g;
    asa.focus({ preventScroll: true });
    setArrastrando(id);

    const lugar = () => {
      const raiz = lista.current.getBoundingClientRect();
      return { x: puntero.x - raiz.left - agarre.x, y: puntero.y - raiz.top - agarre.y };
    };
    g.seguir = () => {
      const { x, y } = lugar();
      elemento.style.transform = `translate(${rejilla ? x - elemento.offsetLeft : 0}px, ${y - elemento.offsetTop}px)`;
    };
    const buscarLugar = () => {
      const { x, y } = lugar();
      const mio = { x: x + elemento.offsetWidth / 2, y: y + elemento.offsetHeight / 2 };
      const desde = orden.current.indexOf(id);
      const todas = casillas();
      let hasta = desde;
      if (rejilla) {
        const distancia = (c) => Math.hypot(centro(c).x - mio.x, centro(c).y - mio.y);
        hasta = todas.reduce((mejor, c, i) => (distancia(c) < distancia(todas[mejor]) ? i : mejor), desde);
      } else {
        while (hasta < todas.length - 1 && mio.y > centro(todas[hasta + 1]).y) hasta += 1;
        if (hasta === desde) while (hasta > 0 && mio.y < centro(todas[hasta - 1]).y) hasta -= 1;
      }
      if (hasta !== desde) acomodar(mover(orden.current, desde, hasta));
      g.seguir();
    };
    const desplazar = () => {
      const borde = puntero.y < MARGEN ? puntero.y - MARGEN : Math.max(0, puntero.y - window.innerHeight + MARGEN);
      if (borde) {
        window.scrollBy(0, borde / 5);
        buscarLugar();
      }
      g.cuadro = requestAnimationFrame(desplazar);
    };
    g.cuadro = requestAnimationFrame(desplazar);

    const alMover = (ev) => {
      puntero.x = ev.clientX;
      puntero.y = ev.clientY;
      buscarLugar();
    };
    const soltar = (ev) => {
      g.quitar();
      const desdeAqui = elemento.style.transform;
      elemento.style.transform = '';
      if (!sinMovimiento()) elemento.animate([{ transform: desdeAqui }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
      gesto.current = null;
      setArrastrando(null);
      if (ev.type === 'pointercancel') setIds(null);
      else if (orden.current.some((x, i) => x !== inicial[i])) confirmar(orden.current);
    };
    // En la ventana y no en el asa: al cambiar de lugar, el navegador suelta el puntero del elemento
    window.addEventListener('pointermove', alMover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
    g.quitar = () => {
      window.removeEventListener('pointermove', alMover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
      cancelAnimationFrame(g.cuadro);
    };
  };

  const alTeclear = (id, nombre) => (e) => {
    const paso = { ArrowUp: -1, ArrowDown: 1, ...(rejilla && { ArrowLeft: -1, ArrowRight: 1 }) }[e.key];
    if (!paso) return;
    e.preventDefault();
    const desde = orden.current.indexOf(id);
    const hasta = desde + paso;
    if (hasta < 0 || hasta >= orden.current.length) return;
    const nuevos = mover(orden.current, desde, hasta);
    acomodar(nuevos);
    setDicho(`${nombre}, lugar ${hasta + 1} de ${nuevos.length}`);
    clearTimeout(pendiente.current?.reloj);
    pendiente.current = { ids: nuevos, reloj: setTimeout(() => confirmar(nuevos), ESPERA_TECLADO) };
  };

  return {
    ordenados: enPantalla.map((id) => porId.get(id)),
    lista,
    arrastrando,
    dicho,
    asa: (id, nombre) => ({
      type: 'button',
      'aria-label': `Mover ${nombre}. Arrastra o usa las flechas`,
      onPointerDown: alBajar(id),
      onKeyDown: alTeclear(id, nombre),
    }),
  };
}
