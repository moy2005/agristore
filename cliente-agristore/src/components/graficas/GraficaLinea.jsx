import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useMedida } from '../../hooks/useMedida';
import { escala } from '../../lib/reportes/linea';
import LineaVolumen, { Esfera, LuzDeEsfera } from './LineaVolumen.jsx';
import '../../estilos/graficas.css';

const ANGOSTA = 640;
const SALTOS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3 };

// Cuánto taparía un recuadro: las cifras de los puntos y la línea entre ellos
const estorbo = (e, valores, { x, y, ancho, alto }) => {
  let puntos = 0;
  valores.forEach((v, i) => {
    const [px, py] = [e.x(i), e.y(v)];
    const cifra = px + 42 > x && px - 22 < x + ancho && py + 14 > y && py + e.fondo[1] - e.letra * 1.6 < y + alto;
    if (cifra) puntos += 3;
    if (i === 0) return;
    for (let k = 1; k < 6; k++) {
      const lx = e.x(i - 1) + ((px - e.x(i - 1)) * k) / 6;
      const ly = e.y(valores[i - 1]) + ((py - e.y(valores[i - 1])) * k) / 6;
      if (lx > x && lx < x + ancho && ly + e.grueso > y && ly + e.fondo[1] < y + alto) puntos += 1;
    }
  });
  return puntos;
};

// Lo que dice el punto señalado. Con una línea se acomoda junto a su punto, donde menos tape;
// con varias, arriba, en el lugar reservado para eso.
function Globo({ e, indice, series, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const { offsetWidth: ancho, offsetHeight: alto } = ref.current;
    const px = e.x(indice);
    const aire = e.ancho < ANGOSTA ? 16 : 28;
    const lados = [px - ancho - aire, px + aire].filter((x) => x >= 0 && x + ancho <= e.ancho);
    let lugares;
    if (series.length === 1) {
      const py = e.y(series[0].valores[indice]);
      const alturas = [py - 46, py + 24, py + 70, py + 120].map((y) => Math.max(0, Math.min(e.y1 - alto - 8, y)));
      lugares = alturas.flatMap((y) => lados.map((x) => ({ x, y, ancho, alto })));
      lugares.sort((a, b) => estorbo(e, series[0].valores, a) - estorbo(e, series[0].valores, b));
    } else {
      lugares = (indice > (e.cuantos - 1) / 2 ? lados : lados.toReversed()).map((x) => ({ x, y: 0 }));
    }
    const { x, y } = lugares[0] ?? { x: Math.max(0, (e.ancho - ancho) / 2), y: 0 };
    ref.current.style.transform = `translate(${x}px, ${y}px)`;
  });
  return (
    <div className="linea__globo" ref={ref} aria-hidden="true">
      {children}
    </div>
  );
}

/**
 * Gráfica de línea con volumen que se acomoda a su espacio.
 * - columnas: [{ corto, mini }]. `mini` es el texto para pantallas angostas.
 * - series: [{ id, nombre, tono, valores }].
 * - medidas: { ancha, angosta }, cada una con `alto` y la forma del trazo (lib/reportes/linea.js).
 * - globo(i): con él, la gráfica se puede recorrer con el mouse, el dedo o las flechas; `leer(i)` es lo mismo en texto.
 */
function GraficaLinea({ etiqueta, columnas, notas, series, medidas, formato, soloCifras, conNombres = false, papel, inicial = 0, globo, leer }) {
  const [caja, ancho] = useMedida();
  const [elegido, setElegido] = useState(null);
  const luz = `g${useId().replace(/[^\w-]/g, '')}`;
  const angosta = ancho < ANGOSTA;
  const { alto, arriba, derecha, ...forma } = angosta ? medidas.angosta : medidas.ancha;
  const cuantos = columnas.length;
  const maximo = Math.max(...series.flatMap((s) => s.valores));

  const e = useMemo(
    () => escala({ ancho, alto, cuantos, maximo, forma, arriba, derecha: conNombres && !angosta ? derecha : 0 }),
    // `forma` es un objeto nuevo en cada dibujo, pero solo cambia junto con `angosta` y `medidas`
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ancho, alto, cuantos, maximo, medidas, angosta, conNombres],
  );
  const textos = useMemo(() => columnas.map((c) => (angosta ? (c.mini ?? c.corto) : c.corto)), [columnas, angosta]);
  const indice = Math.min(elegido ?? inicial, cuantos - 1);

  const senalar = (evento) => {
    const x = evento.clientX - caja.current.getBoundingClientRect().left;
    setElegido(Math.max(0, Math.min(cuantos - 1, Math.round(((x - e.x0) / (e.x1 - e.x0)) * (cuantos - 1)))));
  };
  const mover = (evento) => {
    const destino = evento.key === 'Home' ? 0 : evento.key === 'End' ? cuantos - 1 : indice + (SALTOS[evento.key] ?? NaN);
    if (Number.isNaN(destino)) return;
    evento.preventDefault();
    setElegido(Math.max(0, Math.min(cuantos - 1, destino)));
  };
  const recorrer = globo
    ? {
        role: 'slider',
        tabIndex: 0,
        'aria-valuemin': 1,
        'aria-valuemax': cuantos,
        'aria-valuenow': indice + 1,
        'aria-valuetext': leer(indice),
        onPointerDown: senalar,
        onPointerMove: senalar,
        onKeyDown: mover,
      }
    : { role: 'img' };

  return (
    <div className="linea" ref={caja} style={{ height: alto }} aria-label={etiqueta} {...recorrer}>
      {ancho > 0 && (
        <>
          <svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} aria-hidden="true">
            <LineaVolumen
              e={e}
              columnas={textos}
              notas={notas}
              series={series}
              formato={formato}
              soloCifras={angosta ? soloCifras : undefined}
              sinCifra={globo && indice}
              conNombres={conNombres && !angosta}
              papel={papel}
            />
            {globo && (
              <g className="linea__senal">
                <path stroke="#0f3d2a" strokeWidth="2" strokeDasharray="3 5" d={`M${e.x(indice)},${e.y0 + e.fondo[1]}V${e.y1 + 5}`} />
                {series.map((s, j) => (
                  <g key={s.id}>
                    <defs>
                      <LuzDeEsfera id={`${luz}-${j}`} tono={s.tono} />
                    </defs>
                    <Esfera x={e.x(indice)} y={e.y(s.valores[indice]) + e.grueso / 2} radio={e.punto * 1.45} luz={`${luz}-${j}`} />
                  </g>
                ))}
              </g>
            )}
          </svg>
          {globo && (
            <Globo e={e} indice={indice} series={series}>
              {globo(indice)}
            </Globo>
          )}
        </>
      )}
    </div>
  );
}

export default GraficaLinea;
