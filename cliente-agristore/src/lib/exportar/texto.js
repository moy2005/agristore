// Medir y partir texto para el PDF: un SVG no acomoda los renglones por su cuenta

const lienzo = document.createElement('canvas').getContext('2d');
lienzo.fontKerning = 'none'; // igual que en el PDF, que tampoco junta pares de letras

export const TEXTO = 'Figtree';
export const TITULOS = 'Gabarito';

export const anchoDe = (texto, tamano, peso = 400, fuente = TEXTO) => {
  lienzo.font = `${peso} ${tamano}px ${fuente}`;
  return lienzo.measureText(texto).width;
};

// Las letras del PDF son las del español y otros idiomas de Europa occidental; de las demás se quita
// el acento o, si no hay nada parecido, la letra
const SE_PUEDE = /[ -~\u00a0-\u00ff\u0131\u0152\u0153\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac\u2122\u2212]/u;
export const limpiar = (texto) =>
  [...String(texto).normalize('NFC')]
    .map((letra) => (SE_PUEDE.test(letra) ? letra : [...letra.normalize('NFD')].filter((l) => SE_PUEDE.test(l)).join('')))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();

export const recortar = (texto, ancho, tamano, peso, fuente) => {
  const limpio = limpiar(texto);
  if (anchoDe(limpio, tamano, peso, fuente) <= ancho) return limpio;
  let fin = limpio.length;
  while (fin > 1 && anchoDe(`${limpio.slice(0, fin)}…`, tamano, peso, fuente) > ancho) fin -= 1;
  return `${limpio.slice(0, fin).trimEnd()}…`;
};

// «Lo más alto fue **Riego en mayo**, con $900.» → tramos con su lugar en cada renglón
export function acomodar(texto, ancho, tamano) {
  const palabras = [];
  let fuerte = false;
  limpiar(texto)
    .split(/(\*\*|\s+)/)
    .forEach((parte) => {
      if (parte === '**') fuerte = !fuerte;
      else if (parte) palabras.push({ texto: /^\s+$/.test(parte) ? ' ' : parte, peso: fuerte ? 700 : 400 });
    });
  const renglones = [[]];
  let x = 0;
  let palabra = []; // tramos pegados, como «mayo» y su coma
  const colocar = () => {
    const mide = palabra.reduce((s, p) => s + p.ancho, 0);
    if (x > 0 && x + mide > ancho) {
      renglones.push([]);
      x = 0;
    }
    palabra.forEach((p) => {
      renglones.at(-1).push({ ...p, x });
      x += p.ancho;
    });
    palabra = [];
  };
  palabras.forEach((p) => {
    const mide = anchoDe(p.texto, tamano, p.peso);
    if (p.texto === ' ') {
      colocar();
      if (x > 0) x += mide;
    } else palabra.push({ ...p, ancho: mide });
  });
  colocar();
  return renglones;
}
