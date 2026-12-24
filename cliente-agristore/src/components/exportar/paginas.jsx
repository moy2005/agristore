// Las páginas del PDF, dibujadas en SVG: las mismas que se ven en la ventana de exportar
/* eslint-disable react-refresh/only-export-components -- las páginas se arman juntas con armarPaginas */

import { ALTO, ANCHO, C, MARGEN, POR_HOJA, UTIL } from '../../lib/exportar/medidas';
import { anchoDe, recortar } from '../../lib/exportar/texto';
import { textoAlcanza } from '../../lib/reportes/analisis';
import { escala, TONOS_COMPARAR } from '../../lib/reportes/linea';
import { conMayuscula, DIAS, enPeriodo, formatoCorto, mesCorto, mesLargo, numero, pesos, pesosCortos, plural, rangoDeFechas } from '../../lib/reportes/textos';
import { tinte } from '../../lib/reportes/tinte';
import LineaVolumen from '../graficas/LineaVolumen.jsx';
import { altoDeParrafo, BarraH, BarraV, Marca, Parrafo, Raya, T, TablaPdf, Titulo } from './piezas.jsx';

const DER = ANCHO - MARGEN;
const MAX_CATEGORIAS = 12;

const Grafica = ({ x, y, ancho, alto, forma, derecha, arriba, ...props }) => {
  const e = escala({ ancho, alto, cuantos: props.columnas.length, maximo: Math.max(...props.series.flatMap((s) => s.valores)), forma, derecha, arriba });
  return (
    <g transform={`translate(${x} ${y})`}>
      <LineaVolumen e={e} conSombra={false} {...props} />
    </g>
  );
};

const Dato = ({ x, y, que, cuanto, t = 36, claro = false }) => (
  <>
    <T x={x} y={y} t={15} color={claro ? '#c3d8c9' : C.gris}>
      {que}
    </T>
    <T x={x} y={y + t + 4} t={t} peso={700} color={claro ? '#ffffff' : C.bosque} titulo junta={-0.02}>
      {cuanto}
    </T>
  </>
);

function Portada({ datos: { meses, totales, periodo } }) {
  return (
    <>
      <rect width={ANCHO} height={ALTO} fill={C.bosque} />
      <Marca x={MARGEN} y={56} lado={38} claro />
      <T x={108} y={86} t={30} peso={700} color="#ffffff" titulo>
        AgriStore
      </T>
      <Grafica
        x={20}
        y={128}
        ancho={776}
        alto={480}
        forma={{ fondo: [26, -44], grueso: 15, punto: 10, letra: 15, margen: [20, 30, 50, 44] }}
        columnas={meses.map((m) => mesCorto(m.mes))}
        series={[{ id: 'total', tono: 'lima', valores: meses.map((m) => m.ingresos) }]}
        conGuias={false}
        oscuro
      />
      {['Ventas', periodo.clave === '12m' ? '12 meses' : periodo.clave].map((texto, i) => (
        <T key={texto} x={55} y={732 + i * 106} t={118} peso={700} color="#ffffff" titulo junta={-0.04}>
          {texto}
        </T>
      ))}
      <T x={MARGEN} y={893} t={20} color="#dcebdf">
        {conMayuscula(rangoDeFechas(periodo, periodo.clave === '12m').replace(/^/, 'del '))}
      </T>
      <Raya y={920} color="#3f6455" />
      <Dato x={MARGEN} y={955} que="Ingresos" cuanto={pesos(totales.ingresos)} t={40} claro />
      <Dato x={364} y={955} que="Pedidos" cuanto={numero(totales.pedidos)} t={40} claro />
      <Dato x={538} y={955} que="Compra promedio" cuanto={pesos(totales.promedio)} t={40} claro />
    </>
  );
}

function BarrasPorMes({ y, alto, meses, mejor }) {
  const paso = (ANCHO - 88) / meses.length;
  const ancho = Math.min(paso * 0.72, 70);
  const maximo = meses[mejor].ingresos || 1;
  const base = y + alto - 34;
  return (
    <>
      <rect x="0" y={y} width={ANCHO} height={alto} fill={C.niebla} />
      <Raya x={44} y={base} ancho={ANCHO - 88} color="#9db8a6" grosor={1.5} />
      {meses.map((m, i) => {
        const centro = 44 + paso * (i + 0.5);
        const h = (m.ingresos / maximo) * (alto - 92);
        return (
          <g key={m.mes}>
            <BarraV x={centro - ancho / 2} base={base} ancho={ancho} alto={h} color={i === mejor ? C.accion : C.hoja} />
            <T x={centro} y={base - h - 8} peso={600} lado="centro">
              {pesosCortos(m.ingresos)}
            </T>
            <T x={centro} y={base + 23} peso={600} color={C.gris} lado="centro">
              {mesCorto(m.mes)}
            </T>
          </g>
        );
      })}
    </>
  );
}

function Resumen({ datos: { meses, totales, categorias, periodo }, analisis: { mejorMes }, partes }) {
  const conGrafica = partes.includes('grafica');
  const conTabla = partes.includes('tabla');
  const mejor = meses[mejorMes];
  const total = pesos(totales.ingresos);
  const notas = [
    [`${conMayuscula(mesLargo(mejor.mes))}, el mejor mes`, `Entraron ${pesos(mejor.ingresos)} en ${plural(mejor.pedidos, 'pedido', 'pedidos')}, ${Math.round((mejor.ingresos / totales.ingresos) * 100)}% de todo el periodo.`],
    categorias[0] && [`${categorias[0].nombre} va a la cabeza`, `Vendió ${pesos(categorias[0].total)}.${categorias[1] ? ` Le sigue ${categorias[1].nombre}, con ${pesos(categorias[1].total)}.` : ''}`],
    [`${plural(totales.regresaron, 'cliente regresó', 'clientes regresaron')}`, `De ${numero(totales.clientes)} que compraron, ${Math.round((totales.regresaron / totales.clientes) * 100)}% hizo más de un pedido.`],
  ].filter(Boolean);
  // Los tres títulos al mismo tamaño, el que deje caber al más largo
  const tTitulo = Math.max(17, Math.min(21, ...notas.map(([titulo]) => (21 * 218) / anchoDe(titulo, 21, 700, 'Gabarito'))));
  const yGrafica = conTabla ? 400 : 140;
  const altoGrafica = conTabla ? 384 : 640;
  const yNotas = conGrafica ? 860 : 430;
  return (
    <>
      <Titulo>{periodo.clave === '12m' ? 'Los 12 meses en resumen' : 'El año en resumen'}</Titulo>
      {conTabla && (
        <>
          <T x={56} y={213} t={Math.min(116, 1250 / total.length)} peso={700} color={C.bosque} titulo junta={-0.04}>
            {total}
          </T>
          <T x={MARGEN} y={254} t={17.5} color={C.gris}>
            vendidos {enPeriodo(periodo.clave)}, con envíos y sin contar pedidos cancelados.
          </T>
          {[
            ['Pedidos', numero(totales.pedidos)],
            ['Compra promedio', pesos(totales.promedio)],
            ['Artículos', numero(totales.articulos)],
            ['Clientes', numero(totales.clientes)],
          ].map(([que, cuanto], i) => (
            <g key={que}>
              {i > 0 && <path d={`M${MARGEN + i * 174},288V352`} stroke={C.linea} />}
              <Dato x={MARGEN + i * 174 + (i ? 18 : 0)} y={302} que={que} cuanto={cuanto} />
            </g>
          ))}
        </>
      )}
      {conGrafica && (
        <>
          <Titulo y={yGrafica} t={21}>
            Ingresos por mes
          </Titulo>
          <BarrasPorMes y={yGrafica + 24} alto={altoGrafica} meses={meses} mejor={mejorMes} />
        </>
      )}
      {(conTabla || conGrafica) &&
        notas.map(([titulo, texto], i) => (
          <g key={titulo}>
            <T x={MARGEN + i * 241} y={yNotas} t={tTitulo} peso={700} color={C.bosque} titulo>
              {recortar(titulo, 220, tTitulo, 700, 'Gabarito')}
            </T>
            <Parrafo x={MARGEN + i * 241} y={yNotas + 27} ancho={214} t={15.5} color={C.tinta}>
              {texto}
            </Parrafo>
          </g>
        ))}
    </>
  );
}

// Más de doce categorías no caben con letra legible: las últimas se suman en una
const juntarCategorias = (categorias) => {
  if (categorias.length <= MAX_CATEGORIAS) return categorias;
  const resto = categorias.slice(MAX_CATEGORIAS - 1);
  return [...categorias.slice(0, MAX_CATEGORIAS - 1), { nombre: `Otras ${resto.length}`, total: resto.reduce((s, c) => s + c.total, 0), meses: resto[0].meses.map((_, i) => resto.reduce((s, c) => s + c.meses[i], 0)) }];
};

const miles = (n) => (n ? (n / 1000).toFixed(1) : '');

function PorCategoria({ datos: { meses, categorias, totales }, analisis, partes }) {
  const conGrafica = partes.includes('grafica');
  const conTabla = partes.includes('tabla');
  const tres = categorias.slice(0, 3);
  const maximo = Math.max(...categorias.flatMap((c) => c.meses));
  const mayor = categorias.find((c) => c.meses.includes(maximo));
  const intro = `${conGrafica && tres.length === 3 ? 'Las tres categorías que más venden. ' : ''}Lo más alto fue **${mayor.nombre} en ${mesLargo(meses[mayor.meses.indexOf(maximo)].mes)}**, con ${pesos(maximo)}.`;
  const yGrafica = 104 + altoDeParrafo(intro);
  const altoGrafica = conTabla ? 440 : 660;
  const yTabla = conGrafica ? yGrafica + altoGrafica + 16 : yGrafica + 20;
  const alto = conGrafica ? 26 : 40;
  const filas = juntarCategorias(categorias);
  const maximoTabla = Math.max(...filas.flatMap((c) => c.meses));
  const nombres = tres.map((c) => recortar(c.nombre, 120, 13.5, 700));
  const paso = (UTIL - 166 - 74) / meses.length;
  return (
    <>
      <Titulo>Ventas por mes y categoría</Titulo>
      <Parrafo y={122}>{intro}</Parrafo>
      {conGrafica && (
        <Grafica
          x={50}
          y={yGrafica}
          ancho={716}
          alto={altoGrafica}
          forma={{ fondo: [17, -27], grueso: 9, punto: 6.5, letra: 13.5, margen: [10, 20, 54, 34] }}
          derecha={tres.length > 1 ? Math.max(...nombres.map((n) => anchoDe(n, 13.5, 700))) + 44 : 0}
          columnas={meses.map((m) => mesCorto(m.mes))}
          notas={analisis.notas}
          series={tres.map((c, i) => ({ id: c.nombre, nombre: nombres[i], tono: TONOS_COMPARAR[i], valores: c.meses }))}
          conNombres={tres.length > 1}
        />
      )}
      {conTabla && (
        <>
          {meses.map((m, i) => (
            <T key={m.mes} x={MARGEN + 166 + paso * (i + 0.5)} y={yTabla + 18} t={12.5} peso={600} color={C.gris} lado="centro">
              {mesCorto(m.mes)}
            </T>
          ))}
          <T x={DER} y={yTabla + 18} t={12.5} peso={600} color={C.gris} lado="derecha">
            Total
          </T>
          {filas.map((c, f) => {
            const y = yTabla + 26 + f * alto;
            return (
              <g key={c.nombre}>
                <T x={MARGEN} y={y + alto / 2 + 4.5} t={12.5} peso={600}>
                  {recortar(c.nombre, 156, 12.5, 600)}
                </T>
                {c.meses.map((v, i) => {
                  const { background, color } = tinte(v, maximoTabla);
                  return (
                    <g key={meses[i].mes}>
                      <rect x={MARGEN + 166 + paso * i + 1.5} y={y + 1.5} width={paso - 3} height={alto - 3} rx="4" fill={background} />
                      <T x={MARGEN + 166 + paso * (i + 0.5)} y={y + alto / 2 + 4.5} t={12.5} color={color} lado="centro">
                        {miles(v)}
                      </T>
                    </g>
                  );
                })}
                <T x={DER} y={y + alto / 2 + 4.5} t={12.5} peso={700} lado="derecha">
                  {pesos(c.total)}
                </T>
              </g>
            );
          })}
          <T x={MARGEN} y={yTabla + 26 + filas.length * alto + 22} t={13} color={C.gris}>
            {`Meses en miles de pesos.${totales.envios ? ` No incluye ${pesos(totales.envios)} cobrados por envíos.` : ''}`}
          </T>
        </>
      )}
    </>
  );
}

function CuandoCompran({ y, alto, horario, analisis: { mejorDia, mejorFranja }, sola }) {
  const texto = `El **${mejorDia.nombre}** hubo más pedidos, ${numero(mejorDia.pedidos)} en todo el periodo. El mejor horario es de **${mejorFranja.nombre} h**, con ${numero(mejorFranja.pedidos)}.`;
  return (
    <>
      <Grafica
        x={MARGEN}
        y={sola ? 170 : y}
        ancho={sola ? UTIL : 390}
        alto={sola ? 520 : alto}
        forma={{ fondo: [12, -19], grueso: 8, punto: 6.5, letra: 13.5, margen: [30, 16, 40, 30], fino: 20 }}
        columnas={DIAS.map((d) => d.slice(0, 3))}
        series={[{ id: 'dias', tono: 'verde', valores: horario.dias }]}
        formato={numero}
      />
      {!sola && (
        <T x={490} y={y + 96} t={27} peso={700} color={C.bosque} titulo>
          Cuándo compran
        </T>
      )}
      <Parrafo x={sola ? MARGEN : 490} y={sola ? 122 : y + 132} ancho={sola ? 610 : 266}>
        {texto}
      </Parrafo>
    </>
  );
}

function MesPorMes({ datos: { meses, totales, horario, periodo }, analisis, partes, conHorario }) {
  if (partes.length === 0) {
    return (
      <>
        <Titulo>Cuándo compran</Titulo>
        <CuandoCompran horario={horario} analisis={analisis} sola />
      </>
    );
  }
  const conTabla = partes.includes('tabla');
  const conBarras = partes.includes('grafica');
  const maximo = meses[analisis.mejorMes].ingresos || 1;
  const largo = conTabla ? 178 : 440;
  const columnas = [
    { titulo: 'Mes', x: MARGEN, valor: (m) => `${conMayuscula(mesLargo(m.mes))}${periodo.clave === '12m' ? ` ${m.mes.slice(0, 4)}` : ''}` },
    { titulo: 'Ingresos', x: conTabla ? 471 : DER, lado: 'derecha', peso: 700, valor: (m) => pesos(m.ingresos) },
    ...(conTabla
      ? [
          { titulo: 'Pedidos', x: 558, lado: 'derecha', valor: (m) => numero(m.pedidos) },
          { titulo: 'Artículos', x: 654, lado: 'derecha', valor: (m) => numero(m.articulos) },
          { titulo: 'Promedio', x: DER, lado: 'derecha', valor: (m) => pesos(m.pedidos ? m.ingresos / m.pedidos : 0) },
        ]
      : []),
  ];
  return (
    <>
      <Titulo>Mes por mes</Titulo>
      <TablaPdf
        y={107}
        columnas={columnas}
        filas={meses}
        conRayas={conTabla}
        dibujo={conBarras ? (m, y) => <BarraH x={190} y={y + (conTabla ? 11 : 6)} ancho={(m.ingresos / maximo) * largo} alto={conTabla ? 12 : 22} /> : undefined}
        total={conTabla ? ['Total', pesos(totales.ingresos), numero(totales.pedidos), numero(totales.articulos), pesos(totales.promedio)] : undefined}
      />
      {conHorario && <CuandoCompran y={650} alto={300} horario={horario} analisis={analisis} />}
    </>
  );
}

const existencias = (p) => (p.existencias === null ? '' : p.existencias === 0 ? 'Agotado' : numero(p.existencias));

function Productos({ datos: { periodo, pocas }, analisis: { vendidos }, partes, fotos }) {
  const conTabla = partes.includes('tabla');
  const conBarras = partes.includes('grafica');
  const filas = vendidos.slice(0, POR_HOJA);
  const columnas = [
    { titulo: 'Producto', x: 116, peso: 700, sube: conTabla ? -9 : 0, ancho: conBarras ? 260 : 400, valor: (p) => p.nombre },
    { titulo: 'Ingresos', x: conTabla ? 606 : DER, lado: 'derecha', peso: 700, valor: (p) => pesos(p.ingresos) },
    ...(conTabla
      ? [
          { titulo: 'Piezas', x: 663, lado: 'derecha', valor: (p) => numero(p.piezas) },
          { titulo: 'Existencias', x: DER, lado: 'derecha', valor: existencias, color: (p) => (p.existencias !== null && p.existencias <= pocas ? C.aviso : undefined) },
        ]
      : []),
  ];
  return (
    <>
      <Titulo>Productos más vendidos</Titulo>
      <T x={MARGEN} y={122} t={17.5} color={C.gris}>
        Ordenados por lo que ingresaron {enPeriodo(periodo.clave)}.
      </T>
      <TablaPdf
        y={140}
        alto={52}
        columnas={columnas}
        filas={filas}
        conRayas={conTabla}
        dibujo={(p, y) => (
          <>
            {fotos[p.imagen] && <image href={fotos[p.imagen]} x={MARGEN} y={y + 5} width="42" height="42" />}
            {conTabla && (
              <T x={116} y={y + 41} t={13} color={C.gris}>
                {recortar(p.categoria, 260, 13)}
              </T>
            )}
            {conBarras && <BarraH x={390} y={y + (conTabla ? 20 : 15)} ancho={(p.ingresos / filas[0].ingresos) * (conTabla ? 138 : 270)} alto={conTabla ? 12 : 22} />}
          </>
        )}
      />
    </>
  );
}

function TablaDeClientes({ clientes, cuantos }) {
  return (
    <TablaPdf
      y={138}
      columnas={[
        { titulo: 'Cliente', x: MARGEN, peso: 700, ancho: 206, valor: (c) => c.nombre },
        { titulo: 'Total', x: 502, lado: 'derecha', peso: 700, valor: (c) => pesos(c.total) },
        { titulo: 'Pedidos', x: 598, lado: 'derecha', valor: (c) => numero(c.pedidos) },
        { titulo: 'Última compra', x: DER, lado: 'derecha', valor: (c) => formatoCorto(c.ultima) },
      ]}
      filas={clientes.slice(0, cuantos)}
      dibujo={(c, y) => <BarraH x={278} y={y + 11} ancho={(c.total / clientes[0].total) * 134} />}
    />
  );
}

function ClientesEInventario({ datos: { clientes, diasDeRitmo, pocas }, analisis, conClientes, conInventario }) {
  const filas = analisis.inventario.porSurtir.slice(0, conClientes ? 7 : 22);
  const y = conClientes ? 620 : 91;
  return (
    <>
      {conClientes && (
        <>
          <Titulo>Clientes</Titulo>
          <Parrafo y={122}>{clientes.length > 3 ? `Los tres primeros suman **${analisis.parteDeClientes(3)}%** de los ingresos.` : 'Quiénes compraron más.'}</Parrafo>
          <TablaDeClientes clientes={clientes} cuantos={conInventario ? 12 : 23} />
        </>
      )}
      {conInventario && (
        <>
          <Titulo y={y} t={conClientes ? 27 : 39}>
            Inventario por revisar
          </Titulo>
          <Parrafo y={y + 31}>{filas.length ? `«Alcanza para» se calcula con lo vendido en los últimos ${diasDeRitmo} días.` : 'No hay productos por agotarse.'}</Parrafo>
          {filas.length > 0 && (
            <TablaPdf
              y={y + 45}
              columnas={[
                { titulo: 'Producto', x: MARGEN, ancho: 400, valor: (p) => p.nombre },
                { titulo: 'Existencias', x: 560, lado: 'derecha', valor: (p) => numero(p.existencias), peso: 600, color: (p) => (p.existencias <= pocas ? C.aviso : undefined) },
                { titulo: 'Alcanza para', x: DER, lado: 'derecha', valor: textoAlcanza },
              ]}
              filas={filas}
            />
          )}
        </>
      )}
    </>
  );
}

const Pie = ({ periodo, numero: n }) => (
  <>
    <Marca x={MARGEN} y={1008} lado={20} />
    <T x={88} y={1023} t={15} peso={700} color={C.bosque} titulo>
      AgriStore
    </T>
    <T x={168} y={1023} t={13} color={C.gris}>
      {`Reporte de ventas, ${rangoDeFechas(periodo)}`}
    </T>
    <T x={DER} y={1023} t={15} peso={700} color={C.bosque} lado="derecha" titulo>
      {n}
    </T>
  </>
);

// [{ clave, nombre, contenido }], solo con lo elegido
export function armarPaginas({ datos, analisis, incluye, fotos }) {
  const comun = { datos, analisis };
  const hay = (clave) => incluye[clave].length > 0;
  const lista = [
    { nombre: 'Portada', contenido: <Portada datos={datos} /> },
    hay('resumen') && { nombre: 'Resumen', contenido: <Resumen {...comun} partes={incluye.resumen} /> },
    hay('categorias') && datos.categorias.length > 0 && { nombre: 'Por categoría', contenido: <PorCategoria {...comun} partes={incluye.categorias} /> },
    (hay('meses') || hay('horario')) && { nombre: hay('meses') ? 'Mes por mes' : 'Cuándo compran', contenido: <MesPorMes {...comun} partes={incluye.meses} conHorario={hay('horario')} /> },
    hay('productos') && { nombre: 'Productos', contenido: <Productos {...comun} partes={incluye.productos} fotos={fotos} /> },
    (hay('clientes') || hay('inventario')) && {
      nombre: hay('clientes') ? `Clientes${hay('inventario') ? ' e inventario' : ''}` : 'Inventario',
      contenido: <ClientesEInventario {...comun} conClientes={hay('clientes')} conInventario={hay('inventario')} />,
    },
  ].filter(Boolean);
  return lista.map((p, i) => ({ ...p, contenido: i === 0 ? p.contenido : <>{p.contenido}<Pie periodo={datos.periodo} numero={i + 1} /></> }));
}
