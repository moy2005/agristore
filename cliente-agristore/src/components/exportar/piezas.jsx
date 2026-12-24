/* eslint-disable react-refresh/only-export-components -- Parrafo devuelve una lista de textos */
import { acomodar, limpiar, recortar, TEXTO, TITULOS } from '../../lib/exportar/texto';
import { r1 } from '../../lib/reportes/linea';
import { ALTO, ANCHO, C, MARGEN, UTIL } from '../../lib/exportar/medidas';
import { HOJA_DERECHA, HOJA_IZQUIERDA } from '../marca/Logo.jsx';

const LADOS = { izquierda: 'start', centro: 'middle', derecha: 'end' };

export const T = ({ x, y, t = 14.5, peso = 400, color = C.tinta, lado = 'izquierda', titulo = false, junta = 0, children }) => (
  <text x={r1(x)} y={r1(y)} fontSize={t} fontWeight={peso} fontFamily={titulo ? TITULOS : TEXTO} fill={color} textAnchor={LADOS[lado]} letterSpacing={junta ? r1(t * junta * 10) / 10 : undefined}>
    {children}
  </text>
);

export const Titulo = ({ y = 91, t = 39, children }) => (
  <T x={MARGEN} y={y} t={t} peso={700} color={C.bosque} titulo>
    {children}
  </T>
);

export const altoDeParrafo = (texto, { ancho = 610, t = 17.5 } = {}) => acomodar(texto, ancho, t).length * t * 1.5;

export const Parrafo = ({ x = MARGEN, y, ancho = 610, t = 17.5, color = C.gris, children }) =>
  acomodar(children, ancho, t).map((renglon, i) =>
    renglon.map((p, k) => (
      <T key={`${i}-${k}`} x={x + p.x} y={y + i * t * 1.5} t={t} peso={p.peso} color={p.peso === 700 ? C.tinta : color}>
        {p.texto}
      </T>
    )),
  );

export const Raya = ({ x = MARGEN, y, ancho = UTIL, color = C.linea, grosor = 1 }) => <path d={`M${r1(x)},${r1(y)}H${r1(x + ancho)}`} stroke={color} strokeWidth={grosor} fill="none" />;

export const BarraH = ({ x, y, ancho, alto = 12 }) => {
  const r = Math.min(4, ancho / 2);
  return ancho > 0.5 && <path fill={C.accion} d={`M${r1(x)},${r1(y)}h${r1(ancho - r)}a${r1(r)},${r1(r)} 0 0 1 ${r1(r)},${r1(r)}v${r1(alto - 2 * r)}a${r1(r)},${r1(r)} 0 0 1 ${r1(-r)},${r1(r)}h${r1(r - ancho)}Z`} />;
};

export const BarraV = ({ x, base, ancho, alto, color }) => {
  const r = Math.min(8, alto);
  return alto > 0.5 && <path fill={color} d={`M${r1(x)},${r1(base)}v${r1(r - alto)}a${r1(r)},${r1(r)} 0 0 1 ${r1(r)},${r1(-r)}h${r1(ancho - 2 * r)}a${r1(r)},${r1(r)} 0 0 1 ${r1(r)},${r1(r)}v${r1(alto - r)}Z`} />;
};

export const Marca = ({ x, y, lado, claro = false }) => {
  const color = claro ? '#ffffff' : C.accion;
  return (
    <g transform={`translate(${x} ${y}) scale(${r1((lado / 64) * 1000) / 1000})`}>
      <path fill={claro ? C.lima : C.hoja} d={HOJA_IZQUIERDA} />
      <path fill={color} d={HOJA_DERECHA} />
      <path d="M32 58V34" stroke={color} strokeWidth="6" strokeLinecap="round" fill="none" />
    </g>
  );
};

/**
 * Tabla con renglones a la misma altura.
 * - columnas: [{ titulo, x, lado, valor(fila, i), peso, color(fila), ancho }]. `ancho` recorta lo que no cabe.
 * - dibujo(fila, y): lo que no es texto, como una barra o una foto.
 */
export function TablaPdf({ y, alto = 34, columnas, filas, dibujo, total, conRayas = true }) {
  const fin = y + 34 + filas.length * alto;
  return (
    <>
      {columnas.map((c) => (
        <T key={c.titulo} x={c.x} y={y + 22} t={13.5} peso={600} color={C.gris} lado={c.lado}>
          {c.titulo}
        </T>
      ))}
      {filas.map((fila, i) => {
        const arriba = y + 34 + i * alto;
        return (
          <g key={i}>
            {conRayas && <Raya y={arriba} />}
            {dibujo?.(fila, arriba)}
            {columnas.map((c) => {
              const texto = c.valor(fila, i);
              return (
                <T key={c.titulo} x={c.x} y={arriba + alto / 2 + (c.sube ?? 0) + 5} peso={c.peso} color={c.color?.(fila)} lado={c.lado}>
                  {c.ancho ? recortar(texto, c.ancho, 14.5, c.peso) : limpiar(texto)}
                </T>
              );
            })}
          </g>
        );
      })}
      {total && (
        <>
          <Raya y={fin} color={C.bosque} grosor={2} />
          {columnas.map((c, i) => (
            <T key={c.titulo} x={c.x} y={fin + 26} peso={700} lado={c.lado}>
              {total[i]}
            </T>
          ))}
        </>
      )}
    </>
  );
}

export const Pagina = ({ children, ...props }) => (
  <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} xmlns="http://www.w3.org/2000/svg" style={{ fontKerning: 'none' }} {...props}>
    <rect width={ANCHO} height={ALTO} fill="#ffffff" />
    {children}
  </svg>
);
