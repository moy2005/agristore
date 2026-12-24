import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cambio, conMayuscula, conSigno, DIAS, mesCorto, mesLargo, numero, pesos, plural } from '../../lib/reportes/textos';
import { Barra, Celda, Fila, Tabla } from '../admin/Tabla.jsx';
import GraficaLinea from '../graficas/GraficaLinea.jsx';
import Segmento from '../ui/Segmento.jsx';
import Cifras from './Cifras.jsx';
import VentasPorCategoria from './VentasPorCategoria.jsx';

const MEDIDAS = {
  ancha: { alto: 370, margen: [40, 26, 50, 34], fondo: [15, -24], grueso: 10, punto: 8, letra: 17, fino: 20 },
  angosta: { alto: 270, margen: [30, 12, 40, 26], fondo: [9, -15], grueso: 7, punto: 6, letra: 14.5, fino: 20 },
};

function CuandoCompran({ horario, analisis }) {
  const [por, setPor] = useState('dia');
  const { mejorDia, mejorFranja, franjas } = analisis;
  const dias = por === 'dia';
  const puntos = dias
    ? DIAS.map((nombre, i) => ({ nombre, corto: nombre.slice(0, 3), pedidos: horario.dias[i] }))
    : franjas.map((f) => ({ ...f, corto: `${f.nombre} h`, mini: f.nombre.replace(' a ', '-') }));
  return (
    <section>
      <h2>Cuándo compran</h2>
      <p>
        El <b>{mejorDia.nombre}</b> es el día con más pedidos y el mejor horario es de <b className="junto">{mejorFranja.nombre} h</b>.
      </p>
      <Segmento
        etiqueta="Ver pedidos"
        opciones={[
          ['dia', 'Por día'],
          ['hora', 'Por hora'],
        ]}
        valor={por}
        alCambiar={setPor}
      />
      <GraficaLinea
        etiqueta={`Pedidos ${dias ? 'por día' : 'por hora'}: ${puntos.map((p) => `${p.nombre}, ${p.pedidos}`).join('; ')}`}
        columnas={puntos}
        series={[{ id: por, nombre: 'Pedidos', tono: 'verde', valores: puntos.map((p) => p.pedidos) }]}
        medidas={MEDIDAS}
        formato={numero}
        papel="#ffffff"
      />
    </section>
  );
}

const ESTADOS = [
  ['entregado', 'Entregados'],
  ['enviado', 'Enviados'],
  ['pagado', 'Por enviar'],
  ['cancelado', 'Cancelados'],
];

const EstadoDeLosPedidos = ({ estados }) => (
  <section>
    <h2>Estado de los pedidos</h2>
    <div className="apilada" aria-hidden="true">
      {ESTADOS.filter(([clave]) => estados[clave]).map(([clave]) => (
        <i key={clave} data-estado={clave} style={{ flexGrow: estados[clave] }} />
      ))}
    </div>
    <ul className="estados-pedidos">
      {ESTADOS.map(([clave, texto]) => (
        <li key={clave}>
          <i data-estado={clave} />
          <Link to={`/admin/pedidos?estado=${clave}`}>{texto}</Link>
          <b>{numero(estados[clave] ?? 0)}</b>
        </li>
      ))}
    </ul>
  </section>
);

function ContraElAnterior({ meses, i, enCurso }) {
  if (enCurso && i === meses.length - 1) return 'En curso';
  const diferencia = i > 0 ? cambio(meses[i].ingresos, meses[i - 1].ingresos) : null;
  if (diferencia === null) return 'Sin dato';
  return <span data-cambio={Math.sign(diferencia)}>{conSigno(diferencia)}</span>;
}

function MesPorMes({ meses, totales, analisis, enCurso, conAnio }) {
  const maximo = meses[analisis.mejorMes].ingresos;
  return (
    <section className="reporte__tabla">
      <h2>Mes por mes</h2>
      <Tabla tipo="meses" etiqueta="Ventas de cada mes" columnas={['Mes', null, 'Ingresos', 'Pedidos', 'Artículos', 'Promedio', 'Contra el anterior']}>
        {meses.map((m, i) => (
          <Fila key={m.mes}>
            <Celda de="mes">
              <span className="solo-ancho">{conMayuscula(mesLargo(m.mes))}</span>
              <span className="solo-angosto" aria-hidden="true">
                {mesCorto(m.mes)}
              </span>
              {conAnio && ` ${m.mes.slice(0, 4)}`}
            </Celda>
            <Barra valor={m.ingresos} maximo={maximo} />
            <Celda de="ingresos">{pesos(m.ingresos)}</Celda>
            <Celda de="pedidos">{numero(m.pedidos)}</Celda>
            <Celda de="articulos">{numero(m.articulos)}</Celda>
            <Celda de="promedio">{pesos(m.pedidos ? m.ingresos / m.pedidos : 0)}</Celda>
            <Celda de="cambio">
              <ContraElAnterior meses={meses} i={i} enCurso={enCurso} />
            </Celda>
          </Fila>
        ))}
        <Fila>
          <Celda de="mes">Total</Celda>
          <i aria-hidden="true" />
          <Celda de="ingresos">{pesos(totales.ingresos)}</Celda>
          <Celda de="pedidos">{numero(totales.pedidos)}</Celda>
          <Celda de="articulos">{numero(totales.articulos)}</Celda>
          <Celda de="promedio">{pesos(totales.promedio)}</Celda>
          <Celda de="cambio" />
        </Fila>
      </Tabla>
    </section>
  );
}

function Ventas({ datos, analisis }) {
  const { totales, estados, meses, periodo } = datos;
  const cancelados = estados.cancelado ?? 0;
  return (
    <>
      <Cifras
        datos={[
          ['Ingresos', pesos(totales.ingresos), 'con envíos, sin cancelados'],
          ['Pedidos', numero(totales.pedidos), cancelados ? `y ${plural(cancelados, 'cancelado', 'cancelados')}` : 'ninguno cancelado'],
          ['Compra promedio', pesos(totales.promedio), 'por pedido'],
          ['Artículos', numero(totales.articulos), 'vendidos'],
        ]}
      />
      <VentasPorCategoria meses={meses} categorias={datos.categorias} analisis={analisis} />
      <div className="reporte__mitades">
        <CuandoCompran horario={datos.horario} analisis={analisis} />
        <EstadoDeLosPedidos estados={estados} />
      </div>
      <MesPorMes meses={meses} totales={totales} analisis={analisis} enCurso={periodo.enCurso} conAnio={periodo.clave === '12m'} />
    </>
  );
}

export default Ventas;
