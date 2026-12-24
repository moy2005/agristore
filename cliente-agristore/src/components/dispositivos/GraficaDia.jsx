import { memo, useState } from 'react';
import { formatoHora } from '../../lib/tiempo';

const ALTO = 100; // unidades del dibujo; el tamaño real lo pone la hoja de estilos
const AIRE = 7;

const numero = (v) => Math.round(v);

// Línea de las últimas 24 horas. Si el equipo dejó de reportar, la línea se corta en ese hueco.
// Al pasar el cursor o el dedo, el pie dice la hora y el valor de ese punto.
function GraficaDia({ nombre, unidad, medida, desde, hasta, tramoMin }) {
  const [elegido, setElegido] = useState(null);
  const u = unidad && ` ${unidad}`;

  if (!medida || medida.puntos.length < 2) return <p className="grafica grafica--vacia">Aún no hay suficientes lecturas para la gráfica.</p>;

  const inicio = new Date(desde).getTime();
  const largo = new Date(hasta).getTime() - inicio;
  const { min, max } = medida;
  const puntos = medida.puntos.map(([ts, valor]) => {
    const t = new Date(ts).getTime();
    return {
      t,
      valor,
      x: Math.min(100, Math.max(0, ((t - inicio) / largo) * 100)),
      y: max === min ? ALTO / 2 : AIRE + (ALTO - 2 * AIRE) * (1 - (valor - min) / (max - min)),
    };
  });

  const tramos = [];
  for (const [i, p] of puntos.entries()) {
    if (i === 0 || p.t - puntos[i - 1].t > tramoMin * 60_000 * 1.5) tramos.push([]);
    tramos.at(-1).push(p);
  }
  const linea = (tramo) => tramo.map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('L');

  const elegir = (e) => {
    const caja = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - caja.left) / caja.width) * 100;
    setElegido(puntos.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)));
  };
  const marca = elegido ?? puntos.at(-1);

  return (
    <div className="grafica" onPointerLeave={() => setElegido(null)}>
      <div className="grafica__lienzo" onPointerMove={elegir} onPointerDown={elegir}>
        <svg viewBox={`0 0 100 ${ALTO}`} preserveAspectRatio="none" role="img" aria-label={`${nombre} en las últimas 24 horas: mínimo ${numero(min)}${u}, máximo ${numero(max)}${u}`}>
          {tramos.map((tramo) => (
            <g key={tramo[0].t}>
              <path d={`M${linea(tramo)}L${tramo.at(-1).x} ${ALTO}L${tramo[0].x} ${ALTO}Z`} fill="currentColor" opacity="0.1" />
              <path d={`M${linea(tramo)}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </g>
          ))}
        </svg>
        <i style={{ left: `${marca.x}%`, top: `${(marca.y / ALTO) * 100}%` }} />
      </div>
      <p className="grafica__horas">
        <span>Hace 24 h</span>
        <span>Ahora</span>
      </p>
      <p>
        {elegido ? (
          <b>
            {formatoHora(elegido.t)}: {numero(elegido.valor)}
            {u}
          </b>
        ) : (
          `Mín. ${numero(min)}${u}, máx. ${numero(max)}${u}`
        )}
      </p>
    </div>
  );
}

export default memo(GraficaDia);
