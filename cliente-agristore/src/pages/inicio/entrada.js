// Entrada de la portada: el brote del logotipo crece, su nombre viaja a la cabecera y las hojas
// se convierten en la plántula de la escena. Trabaja sobre los elementos ya colocados por CSS.

import { frena, limitar, lineal, mezclar, mezclarColor, suaviza, tramo } from '../../lib/escena/curvas';

const HOJA_I = [31, 41, 31, 27, 23, 19, 6, 18, 6, 33, 15, 42, 31, 41];
const HOJA_D = [33, 33, 33, 19, 41, 10, 58, 9, 58, 25, 49, 34, 33, 33];
const TALLO = [29, 33, 29, 41, 29, 47, 29, 55, 29, 59, 35, 59, 35, 55, 35, 47, 35, 41, 35, 33];

// Silueta de la plántula en su foto (0 a 1). `PIE` es donde el tallo sale de la tierra
export const PIE = [0.53, 0.955];
const SILUETA_I = [0.4944, 0.5603, 0.5235, 0.3338, 0.2422, 0.2912, 0.0783, 0.3416, 0.181, 0.448, 0.3198, 0.644, 0.4944, 0.5603];
const SILUETA_D = [0.5616, 0.5551, 0.5018, 0.3462, 0.755, 0.2322, 0.9192, 0.1909, 0.8976, 0.3608, 0.7964, 0.6412, 0.5616, 0.5551];
const SILUETA_T = [0.4905, 0.5715, 0.5071, 0.6106, 0.508, 0.8055, 0.5057, 0.9511, 0.5057, 0.9603, 0.5543, 0.9603, 0.5543, 0.9511, 0.552, 0.8055, 0.5529, 0.6106, 0.5695, 0.5715];

export const SALE = 1.5; // segundo en que el logotipo empieza a transformarse
const FIN = SALE + 2.6;

const trazo = (p) => {
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length; i += 6) d += `C${p.slice(i, i + 6).join(' ')}`;
  return `${d}Z`;
};
const puntos = (p, f) => p.flatMap((x, i) => (i % 2 ? [] : f(x, p[i + 1])));
const abrir = (p, ox, oy, escala, giro) =>
  puntos(p, (x, y) => {
    const [dx, dy, c, s] = [x - ox, y - oy, Math.cos(giro), Math.sin(giro)];
    return [ox + escala * (dx * c - dy * s), oy + escala * (dx * s + dy * c)];
  });

// raiz: sección de la portada. vertical: composición de celular. planta(): { x, y, lado } de su foto
export function crearEntrada({ raiz, cabecera, vertical, planta }) {
  const en = (selector) => raiz.querySelector(selector);
  const [hojaI, hojaD, tallo] = raiz.querySelectorAll('.portada__brote path');
  const nombre = en('.portada__nombre');
  const camara = en('.portada__escena');
  const brote = en('.portada__brote');
  const lineas = [...raiz.querySelectorAll('.portada__titulo i')];
  const apoyos = [en('.portada__texto p'), en('.portada__acciones')];
  const categorias = en('.portada__categorias');
  const logo = cabecera?.querySelector('.logo__brote');
  const logoNombre = cabecera?.querySelector('.logo__nombre');
  const deCabecera = cabecera ? [...cabecera.children].filter((e) => !e.contains(logo)) : [];
  let m;

  const medir = () => {
    const base = raiz.getBoundingClientRect();
    const destino = logoNombre?.getBoundingClientRect() ?? { left: base.left + 20, top: base.top + 20, width: 120, height: 30 };
    const marco = planta();
    const enFoto = (x, y) => [marco.x + x * marco.lado, marco.y + y * marco.lado];
    m = {
      cx: base.width / 2,
      cy: Math.min(base.height, window.innerHeight) * 0.495,
      escala: vertical ? 1.25 : 1.62,
      escalaNombre: vertical ? 1.9 : 2.9,
      arco: vertical ? 40 : 110,
      nombre: { x: destino.left - base.left, y: destino.top - base.top + destino.height / 2, ancho: destino.width },
      hojaI: puntos(SILUETA_I, enFoto),
      hojaD: puntos(SILUETA_D, enFoto),
      tallo: puntos(SILUETA_T, enFoto),
      pie: enFoto(...PIE),
    };
    if (logoNombre) nombre.style.fontSize = getComputedStyle(logoNombre).fontSize;
    nombre.style.left = `${m.nombre.x}px`;
    nombre.style.top = `${m.nombre.y}px`;
    camara.style.transformOrigin = `${m.pie[0]}px ${m.pie[1]}px`;
    brote.style.transformOrigin = camara.style.transformOrigin;
  };
  medir();

  const mostrar = (elemento, k, subida = 0) => {
    elemento.style.opacity = k;
    if (subida) elemento.style.transform = `translateY(${(1 - k) * subida}px)`;
  };

  // Coloca todo en el segundo t. Devuelve cuánto se ve de la planta y el radio de la escena
  const colocar = (t) => {
    const k = m.escala;
    const cambio = tramo(t, SALE, 1.05, suaviza);
    const junta = tramo(t, 0.72, 0.6, suaviza);
    const total = 64 * k + 10 + m.nombre.ancho * m.escalaNombre;
    const x0 = mezclar(m.cx - 32 * k, m.cx - total / 2, junta);
    const y0 = m.cy - 34 * k;
    const salto = Math.sin(Math.pow(cambio, 0.45) * Math.PI) * m.arco;
    const morfa = (desde, hacia) => trazo(puntos(desde, (x, y) => [x0 + x * k, y0 + y * k + salto]).map((v, i) => mezclar(v, hacia[i], cambio)));

    const crece = tramo(t, 0.05, 0.55);
    const abreI = tramo(t, 0.3, 0.6);
    const abreD = tramo(t, 0.42, 0.6);
    hojaI.setAttribute('d', morfa(abrir(HOJA_I, 31, 41, abreI, (1 - abreI) * 1.1), m.hojaI));
    hojaD.setAttribute('d', morfa(abrir(HOJA_D, 33, 33, abreD, (abreD - 1) * 1.1), m.hojaD));
    tallo.setAttribute('d', morfa(puntos(TALLO, (x, y) => [x, 58 - (58 - y) * crece]), m.tallo));
    hojaI.setAttribute('fill', mezclarColor('#c9ec7a', '#6fae32', cambio));
    hojaD.setAttribute('fill', mezclarColor('#ffffff', '#7dbb3a', cambio));
    tallo.setAttribute('fill', mezclarColor('#ffffff', '#86bf2f', cambio));

    const zoom = mezclar(1.045, 1, tramo(t, SALE + 0.9, 3.2));
    camara.style.transform = `scale(${zoom})`;
    brote.style.opacity = 1 - tramo(t, SALE + 1.22, 0.25, lineal);
    brote.style.transform = `scale(${mezclar(1, zoom, cambio)})`;

    const sube = tramo(t, SALE, 0.95, suaviza);
    const lado = tramo(t, SALE + 0.22, 0.85, suaviza);
    const dx = mezclar(x0 + 64 * k + 10 - m.nombre.x, 0, lado); // sale pegado al brote
    const dy = mezclar(m.cy - m.nombre.y, 0, sube);
    nombre.style.transform = `translate(${dx}px, ${dy}px) translateY(-50%) scale(${mezclar(m.escalaNombre, 1, sube)})`;
    nombre.style.clipPath = `inset(-20% ${100 - junta * 104}% -20% 0)`;

    if (logo) {
      logo.style.opacity = 1;
      logo.style.transformOrigin = '50% 90%';
      logo.style.transform = `scale(${tramo(t, SALE + 0.85, 0.5)})`;
    }
    deCabecera.forEach((e, i) => mostrar(e, tramo(t, SALE + 1 + i * 0.07, 0.5)));
    lineas.forEach((e, i) => {
      e.style.transform = `translateY(${(1 - tramo(t, SALE + 1.05 + i * 0.09, 0.85)) * 116}%)`;
    });
    apoyos.forEach((e, i) => mostrar(e, tramo(t, SALE + 1.45 + i * 0.1, 0.7), 22));
    mostrar(categorias, tramo(t, SALE + 1.75, 0.8), 18);

    const avance = limitar((t - SALE - 0.86) / 1.5);
    return {
      planta: tramo(t, SALE + 0.92, 0.32, lineal),
      escena: avance * avance * (3 - 2 * avance) * 0.55 + 0.45 * avance ** 3,
      termino: t >= FIN,
    };
  };

  // Quita todo lo que se puso a mano: queda lo que dice el CSS
  const limpiar = () => {
    for (const e of [nombre, brote, logo, categorias, ...deCabecera, ...lineas, ...apoyos]) e?.removeAttribute('style');
  };

  // Último acercamiento de la cámara, ya con la portada en uso
  const asentar = (t) => {
    const falta = 0.045 * (1 - frena(limitar((t - SALE - 0.9) / 3.2)));
    camara.style.transform = falta > 0.0002 ? `scale(${1 + falta})` : '';
  };

  return { medir, colocar, limpiar, asentar };
}
