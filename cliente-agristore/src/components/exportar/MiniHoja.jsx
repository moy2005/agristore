// Una hoja del Excel en pequeño: se dibuja con la misma descripción con que se guarda el archivo

import { Fragment, memo } from 'react';
import { anchoDe, recortar } from '../../lib/exportar/texto';
import { pixeles } from '../../lib/exportar/libro';
import { escala, TONOS_COMPARAR } from '../../lib/reportes/linea';
import { conSigno, numero, pesos, pesosCortos } from '../../lib/reportes/textos';
import { tinte } from '../../lib/reportes/tinte';
import LineaVolumen from '../graficas/LineaVolumen.jsx';

const ALTO_FILA = 20;
const PROPORCION = 0.6;

const enFecha = (dias) => new Date(Date.UTC(1899, 11, 30) + dias * 86_400_000).toISOString().slice(0, 10).split('-').reverse().join('/');

const escribir = (v, formato = '') => {
  if (typeof v !== 'number') return v ?? '';
  if (formato.includes('%')) return conSigno(Math.round(v * 100));
  if (formato.includes('yy')) return enFecha(v);
  if (formato.endsWith('0.00')) return `$${v.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return formato.includes('$') ? pesos(v) : numero(v);
};

// Un encabezado que no cabe baja su última palabra a otro renglón
const enRenglones = (texto, ancho, t, peso, ajusta) => {
  if (texto === '') return [];
  const corte = String(texto).lastIndexOf(' ');
  const partes = ajusta && corte > 0 && anchoDe(texto, t, peso) > ancho ? [texto.slice(0, corte), texto.slice(corte + 1)] : [texto];
  return partes.map((p) => recortar(p, ancho, t, peso));
};

const numeroDeColumna = (letras) => [...letras].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0);
const rango = (ref) => {
  const [, a, b, c, d] = ref.match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/);
  return { c0: numeroDeColumna(a), f0: Number(b), c1: numeroDeColumna(c), f1: Number(d) };
};

function Grafica({ grafica: { tipo, nombres, series, mejor, formatoCorto }, x, y, ancho, alto }) {
  const maximo = Math.max(1, ...series.flatMap((s) => s.valores));
  if (tipo === 'lineas') {
    const e = escala({ ancho, alto, cuantos: nombres.valores.length, maximo, forma: { fondo: [30, -46], grueso: 14, punto: 9, letra: 18, margen: [20, 40, 80, 50] } });
    return (
      <g transform={`translate(${x} ${y})`}>
        <LineaVolumen e={e} columnas={nombres.valores} series={series.map((s, i) => ({ id: s.nombre, tono: TONOS_COMPARAR[i], valores: s.valores }))} />
      </g>
    );
  }
  const cuantos = nombres.valores.length;
  const acostada = tipo === 'barras';
  const nombresAncho = acostada ? 240 : 0;
  const paso = (acostada ? alto : ancho) / cuantos;
  const grueso = paso * (acostada ? 0.66 : 0.7);
  return series[0].valores.map((v, i) => {
    const largo = (v / maximo) * (acostada ? ancho - nombresAncho - 90 : alto - 62);
    const centro = paso * (i + 0.5);
    const fill = i === mejor ? '#1c7c3f' : series[0].color;
    const cifra = formatoCorto ? pesosCortos(v) : numero(v);
    return acostada ? (
      <g key={nombres.valores[i]} fontSize="14.5">
        <text x={x + nombresAncho - 10} y={y + centro + 5} textAnchor="end">
          {recortar(nombres.valores[i], nombresAncho - 14, 14.5)}
        </text>
        <rect x={x + nombresAncho} y={y + centro - grueso / 2} width={largo} height={grueso} fill={fill} />
        <text x={x + nombresAncho + largo + 8} y={y + centro + 5} fontWeight="700">
          {pesos(v)}
        </text>
      </g>
    ) : (
      <g key={nombres.valores[i]} fontSize="14" textAnchor="middle">
        <rect x={x + centro - grueso / 2} y={y + alto - 32 - largo} width={grueso} height={largo} fill={fill} />
        <text x={x + centro} y={y + alto - 40 - largo} fontWeight="700">
          {cifra}
        </text>
        <text x={x + centro} y={y + alto - 12} fill="#46594e">
          {recortar(nombres.valores[i], paso - 4, 14)}
        </text>
      </g>
    );
  });
}

function MiniHoja({ hoja }) {
  const anchos = hoja.anchos.map(pixeles);
  const xs = anchos.reduce((lista, a) => [...lista, lista.at(-1) + a], [0]);
  const ancho = xs.at(-1);
  const alto = Math.round(ancho * PROPORCION);
  const altoDe = (f) => (hoja.filas[f]?.alto ? (hoja.filas[f].alto * 4) / 3 : ALTO_FILA);
  const ys = [0];
  while (ys.at(-1) < alto) ys.push(ys.at(-1) + altoDe(ys.length));
  const visibles = Array.from({ length: ys.length - 1 }, (_, i) => i + 1);
  const x = (c) => xs[c - 1];
  const y = (f) => ys[f - 1];

  const reglas = hoja.reglas.map((r) => {
    const zona = rango(r.ref);
    const valores = [];
    if (r.tipo === 'barra' || r.tipo === 'calor') {
      for (let f = zona.f0; f <= zona.f1; f++) for (let c = zona.c0; c <= zona.c1; c++) valores.push(Number(hoja.filas[f].celdas[c].v) || 0);
    }
    return { ...r, ...zona, maximo: Math.max(1, ...valores) };
  });

  // El fondo de cada celda y, aparte, su texto: así un título puede seguir sobre las celdas de al lado
  const celdas = visibles.flatMap((f) =>
    Object.entries(hoja.filas[f]?.celdas ?? {}).map(([columna, { v, e = {} }]) => {
      const c = Number(columna);
      const unida = hoja.unidas.map(rango).find((u) => u.f0 === f && u.c0 === c);
      const largo = unida ? x(unida.c1 + 1) - x(c) : anchos[c - 1];
      const h = altoDe(f);
      const aqui = typeof v === 'number' ? reglas.filter((r) => f >= r.f0 && f <= r.f1 && c >= r.c0 && c <= r.c1) : [];
      const barra = aqui.find((r) => r.tipo === 'barra');
      const cumple = aqui.find((r) => (r.tipo === 'menor' && v < r.valor) || (r.tipo === 'mayor' && v > r.valor) || (r.tipo === 'hasta' && v <= r.valor));
      const calor = aqui.find((r) => r.tipo === 'calor');
      const colores = calor && tinte(v, calor.maximo);
      const texto = escribir(v, e.formato);
      const fondo = colores?.background ?? cumple?.fondo ?? e.fondo;
      const t = ((e.t ?? 12) * 4) / 3;
      const peso = e.negrita || cumple?.negrita ? 700 : 400;
      const derecha = e.lado === 'derecha';
      const sangria = 5 + (e.sangria ?? 0) * 9;
      const sigue = !e.linea && !e.ajusta && !unida;
      const renglones = enRenglones(texto, (sigue ? ancho - x(c) : largo) - sangria - 3, t, peso, e.ajusta);
      const y0 = y(f) + (e.abajo ? h - 7 : h / 2 + t * 0.35) - ((renglones.length - 1) * t * 1.15) / 2;
      return {
        clave: `${f}-${c}`,
        fondo: (
          <>
            {fondo && <rect x={x(c)} y={y(f)} width={largo} height={h} fill={fondo} stroke={fondo} strokeWidth="0.6" />}
            {barra && <rect x={x(c) + 2} y={y(f) + 2} width={(v / barra.maximo) * (largo - 4)} height={h - 4} fill="#c5e4b9" />}
            {e.linea && <path d={`M${x(c)},${y(f) + (e.linea === 'arriba' ? 0 : h)}h${largo}`} stroke={e.linea === 'arriba' ? '#0f3d2a' : '#cfdfd3'} strokeWidth={e.linea === 'arriba' ? 2.5 : 1} />}
          </>
        ),
        texto: renglones.map((renglon, i) => (
          <text key={i} x={derecha ? x(c) + largo - sangria : x(c) + sangria} y={y0 + i * t * 1.15} fontSize={t} fontWeight={peso} textAnchor={derecha ? 'end' : 'start'} fill={colores?.color ?? cumple?.color ?? e.color}>
            {renglon}
          </text>
        )),
      };
    }),
  );

  return (
    <svg viewBox={`0 0 ${ancho} ${alto}`} fontFamily="Figtree" fill="#12291d">
      <rect width={ancho} height={alto} fill="#fff" />
      <g shapeRendering="crispEdges">
        {celdas.map(({ clave, fondo }) => (
          <Fragment key={clave}>{fondo}</Fragment>
        ))}
      </g>
      {celdas.map(({ clave, texto }) => (
        <Fragment key={clave}>{texto}</Fragment>
      ))}
      {hoja.imagenes
        .filter((i) => i.fila < ys.length)
        .map((i) => (
          <image key={`${i.fila}-${i.columna}`} href={i.datos} x={x(i.columna) + i.corrido[0]} y={y(i.fila) + i.corrido[1]} width={i.lado} height={i.lado} />
        ))}
      {hoja.graficas
        .filter((g) => g.fila < ys.length)
        .map((g) => (
          <Grafica key={g.descripcion} grafica={g} x={x(g.columna ?? 2) + (g.corrido?.[0] ?? 0)} y={y(g.fila)} ancho={g.ancho} alto={g.alto} />
        ))}
    </svg>
  );
}

export default memo(MiniHoja);
