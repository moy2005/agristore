import { memo, useId } from 'react';
import { curva, mezclar, r1, TONOS } from '../../lib/reportes/linea';

const CLARO = { piso: '#ffffff', canto: '#d3e0d6', lado: '#c0d1c5', guia: '#d3e0d6', texto: '#12291d', sombra: 0.22, relleno: 0.42, brillo: 0.6, borde: '#ffffff', nota: '#46594e' };
const OSCURO = { piso: '#1b5239', canto: '#0a2f20', lado: '#0c3625', guia: '#2f5a45', texto: '#dcebdf', sombra: 0.5, relleno: 0.5, brillo: 0.45, borde: '#0f3d2a', nota: '#c3d8c9' };

const SALE = 26; // lo que sobresale el piso a cada lado
const CANTO = 12;

const Letra = ({ borde, children, ...props }) => (
  <>
    {/* Contorno del color del fondo: la cifra se lee aunque quede sobre la cinta */}
    {borde && (
      <text textAnchor="middle" fill={borde} stroke={borde} strokeWidth="5" strokeLinejoin="round" {...props}>
        {children}
      </text>
    )}
    <text textAnchor="middle" {...props}>
      {children}
    </text>
  </>
);

function Piso({ e, cuantos, c, id, conSombra }) {
  const y = e.y1 + 5;
  const izq = e.x0 - SALE;
  const der = e.x1 + SALE;
  return (
    <>
      {conSombra && <ellipse cx={r1((e.x0 + e.x1 + e.fondo[0]) / 2)} cy={y + CANTO} rx={r1((e.x1 - e.x0) / 2 + 40)} ry="15" fill={`url(#${id}-sombra)`} />}
      <path fill={c.piso} d={`M${e.en(izq, y, -0.12)}L${e.en(der, y, -0.12)}L${e.en(der, y, 1.2)}L${e.en(izq, y, 1.2)}Z`} />
      <path fill={c.canto} d={`M${e.en(izq, y, -0.12)}L${e.en(der, y, -0.12)}L${e.en(der, y + CANTO, -0.12)}L${e.en(izq, y + CANTO, -0.12)}Z`} />
      <path fill={c.lado} d={`M${e.en(der, y, -0.12)}L${e.en(der, y, 1.2)}L${e.en(der, y + CANTO, 1.2)}L${e.en(der, y + CANTO, -0.12)}Z`} />
      {Array.from({ length: cuantos }, (_, i) => (
        <path key={i} stroke={c.guia} strokeWidth="1.5" d={`M${e.en(e.x(i), y, -0.12)}L${e.en(e.x(i), y, 1.2)}`} />
      ))}
    </>
  );
}

function Cinta({ e, trazo, tono, z, corte, primera, c, id }) {
  const t = TONOS[tono];
  const piso = e.y1 + 5;
  const inicio = trazo[0];
  const fin = trazo.at(-1);
  const frente = trazo.map(([x, y]) => e.en(x, y)).join('L');
  const abajo = trazo
    .map(([x, y]) => e.en(x, Math.min(y + e.grueso, piso)))
    .reverse()
    .join('L');
  return (
    <>
      <defs>
        <linearGradient id={`${id}-corte`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.medio} stopOpacity={r1(c.relleno * corte * 10) / 10} />
          <stop offset="1" stopColor={t.medio} stopOpacity="0.05" />
        </linearGradient>
      </defs>
      {primera && <path fill="#06180f" opacity={c === OSCURO ? 0.3 : 0.11} d={`M${e.en(inicio[0], piso)}L${e.en(fin[0], piso)}L${e.en(fin[0], piso, 1)}L${e.en(inicio[0], piso, 1)}Z`} />}
      {/* La cinta se aclara al bajar y se oscurece al subir, como si la luz llegara de la derecha */}
      {trazo.slice(1).map(([bx, by], i) => {
        const [ax, ay] = trazo[i];
        const luz = 0.5 + 0.5 * Math.tanh(((by - ay) / (bx - ax)) * 1.15 + 0.18);
        const color = luz > 0.5 ? mezclar(t.medio, t.luz, (luz - 0.5) * 2) : mezclar(t.sombra, t.medio, luz * 2);
        return <path key={i} fill={color} stroke={color} strokeWidth="0.8" d={`M${e.en(ax, ay)}L${e.en(bx, by)}L${e.en(bx, by, z)}L${e.en(ax, ay, z)}Z`} />;
      })}
      <path fill={t.sombra} d={`M${e.en(fin[0], fin[1])}L${e.en(fin[0], fin[1], z)}L${e.en(fin[0], fin[1] + e.grueso, z)}L${e.en(fin[0], fin[1] + e.grueso)}Z`} />
      <path fill={`url(#${id}-corte)`} d={`M${frente}L${e.en(fin[0], piso)}L${e.en(inicio[0], piso)}Z`} />
      <path fill={t.canto} d={`M${frente}L${abajo}Z`} />
      <path fill="none" stroke="#ffffff" strokeOpacity={c.brillo} strokeWidth="1.6" strokeLinejoin="round" d={`M${frente}`} />
    </>
  );
}

export const LuzDeEsfera = ({ id, tono }) => (
  <radialGradient id={id} cx="0.36" cy="0.3" r="0.75">
    <stop offset="0" stopColor="#ffffff" />
    <stop offset="0.35" stopColor={TONOS[tono].luz} />
    <stop offset="1" stopColor={TONOS[tono].sombra} />
  </radialGradient>
);

export const Esfera = ({ x, y, radio, luz, borde = '#ffffff' }) => <circle cx={r1(x)} cy={r1(y)} r={r1(radio)} fill={`url(#${luz})`} stroke={borde} strokeWidth="2.5" />;

// La cifra va arriba de su punto; si la línea sube o baja con fuerza, se hace a un lado
const lugarDeCifra = (e, valores, i) => {
  const v = valores[i];
  const antes = valores[i - 1] ?? v;
  const despues = valores[i + 1] ?? v;
  const esPico = (v > antes && v > despues) || (v < antes && v < despues);
  const lado = esPico || valores.length < 2 ? 0 : Math.tanh(((e.y(despues) - e.y(antes)) / (e.x(1) - e.x(0))) * 0.55);
  const orilla = e.letra * 1.6;
  return {
    x: r1(Math.max(orilla, Math.min(e.ancho - orilla + (e.sale ?? 0), e.x(i) + e.fondo[0] / 2 + lado * e.letra * 1.75))),
    y: r1(e.y(v) + e.fondo[1] - e.letra * 0.6 + Math.abs(lado) * e.letra * 0.55),
  };
};

// Los nombres al final de cada línea se separan para no encimarse
const lugarDeNombres = (e, series) => {
  const nombres = series.map((s) => ({ ...s, y: e.y(s.valores.at(-1)) + e.fondo[1] / 2 })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < nombres.length; i++) nombres[i].y = Math.max(nombres[i].y, nombres[i - 1].y + e.letra * 1.5);
  const sobra = Math.max(0, nombres.at(-1).y - e.y1 + 4);
  return nombres.map((n) => ({ ...n, y: r1(n.y - sobra) }));
};

/**
 * Dibujo de la gráfica, sin nada interactivo: lo usan la pantalla y el PDF. Va dentro de un <svg>.
 * - e: medidas (ver escala()).
 * - columnas: textos de abajo; notas: { índice: texto chico debajo }.
 * - series: [{ id, nombre, tono, valores }].
 * - conSombra: la del piso. El PDF no la lleva: ahí un degradado no puede desvanecerse.
 * - formato: escribe las cifras sobre la línea; sin él no se ponen. `soloCifras` limita en cuáles puntos
 *   y `sinCifra` quita la del punto que ya la muestra en otro lugar.
 */
function LineaVolumen({ e, columnas, notas, series, formato, soloCifras, sinCifra, conNombres = false, conGuias = true, conSombra = true, oscuro = false, papel }) {
  const id = `l${useId().replace(/[^\w-]/g, '')}`;
  const c = oscuro ? OSCURO : CLARO;
  const varias = series.length > 1;
  const cuerpo = series.map((s) => ({ ...s, puntos: s.valores.map((v, i) => [e.x(i), e.y(v)]) }));

  return (
    <g fontFamily="Figtree" fontSize={e.letra}>
      <defs>
        <radialGradient id={`${id}-sombra`}>
          <stop offset="0" stopColor="#06180f" stopOpacity={c.sombra} />
          <stop offset="1" stopColor="#06180f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Piso e={e} cuantos={columnas.length} c={c} id={id} conSombra={conSombra} />
      {conGuias &&
        [1, 2, 3, 4].map((k) => {
          const y = e.y1 - ((e.y1 - e.y0) * k) / 4;
          return <path key={k} stroke={c.guia} strokeWidth="1.2" d={`M${e.en(e.x0 - SALE, y, 1.2)}L${e.en(e.x1 + SALE, y, 1.2)}`} />;
        })}
      {cuerpo.map(
        (s, j) =>
          s.puntos.length > 1 && (
            <g key={s.id} className="linea__trazo">
              <Cinta e={e} trazo={curva(s.puntos, e.fino)} tono={s.tono} z={varias ? 0.62 : 1} corte={varias ? 0.3 : 1} primera={j === 0} c={c} id={`${id}-${j}`} />
            </g>
          ),
      )}
      {/* Los puntos y las cifras, por encima de todas las cintas */}
      {cuerpo.map((s, j) => (
        <g key={s.id} className="linea__trazo">
          <defs>
            <LuzDeEsfera id={`${id}-luz${j}`} tono={s.tono} />
          </defs>
          {s.puntos.map(([x, y], i) => (
            <Esfera key={i} x={x} y={y + e.grueso / 2} radio={e.punto} luz={`${id}-luz${j}`} borde={c.borde} />
          ))}
          {formato &&
            s.valores.map(
              (v, i) =>
                (!soloCifras || soloCifras.includes(i)) &&
                i !== sinCifra && (
                  <Letra key={i} {...lugarDeCifra(e, s.valores, i)} fontWeight="700" fill={c.texto} borde={papel}>
                    {formato(v)}
                  </Letra>
                ),
            )}
        </g>
      ))}
      {columnas.map((texto, i) => (
        <Letra key={i} x={r1(e.x(i) - e.fondo[0] * 0.12)} y={e.y1 + CANTO + 12 + e.letra} fontWeight="600" fill={c.texto}>
          {texto}
        </Letra>
      ))}
      {Object.entries(notas ?? {}).map(([i, texto]) => (
        <Letra key={i} x={r1(e.x(Number(i)) - e.fondo[0] * 0.12)} y={r1(e.y1 + CANTO + 13 + e.letra * 2)} fontSize={r1(e.letra * 0.84)} fill={c.nota}>
          {texto}
        </Letra>
      ))}
      {conNombres &&
        lugarDeNombres(e, series).map((s) => (
          <g key={s.id}>
            <rect x={r1(e.x1 + e.fondo[0] + 32)} y={r1(s.y - 7)} width="14" height="14" rx="4" fill={TONOS[s.tono].medio} stroke={TONOS[s.tono].canto} strokeWidth="1.5" />
            <text x={r1(e.x1 + e.fondo[0] + 54)} y={r1(s.y + e.letra * 0.35)} fontWeight="700" fill={c.texto}>
              {s.nombre}
            </text>
          </g>
        ))}
    </g>
  );
}

export default memo(LineaVolumen);
