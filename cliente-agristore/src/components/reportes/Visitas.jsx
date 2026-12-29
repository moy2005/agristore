import { enPeriodo, numero } from '../../lib/reportes/textos';
import { Barra, Celda, Fila, Tabla } from '../admin/Tabla.jsx';

const QUE_PASO = [
  ['producto', 'Se abrió un producto'],
  ['carrito', 'Se agregó algo al carrito'],
  ['pedido', 'Se confirmó un pedido'],
  ['registro', 'Se creó una cuenta'],
];

const NOTA = 'Solo cuenta a quienes aceptaron la medición, así que lo real es mayor. No cuenta lo que haces como administrador.';

function Visitas({ datos }) {
  const { visitas, periodo } = datos;
  const maximo = Math.max(...Object.values(visitas));
  if (maximo === 0) {
    return (
      <p className="consultado">
        Todavía no hay visitas contadas {enPeriodo(periodo.clave)}. {NOTA}
      </p>
    );
  }
  return (
    <>
      <div className="frase">
        <b>{numero(visitas.producto)}</b>
        <p>
          {visitas.producto === 1 ? 'vez se abrió' : 'veces se abrió'} un producto de la tienda {enPeriodo(periodo.clave)}.
        </p>
      </div>
      <section className="reporte__tabla">
        <h2>De la visita al pedido</h2>
        <Tabla tipo="visitas" etiqueta="Qué pasó en la tienda" columnas={['Qué pasó', null, 'Veces']}>
          {QUE_PASO.map(([clave, texto]) => (
            <Fila key={clave}>
              <Celda de="nombre">{texto}</Celda>
              {visitas[clave] > 0 ? <Barra valor={visitas[clave]} maximo={maximo} /> : <i className="barra" aria-hidden="true" />}
              <Celda de="veces">{numero(visitas[clave])}</Celda>
            </Fila>
          ))}
        </Tabla>
        <p className="reporte__nota">{NOTA}</p>
      </section>
    </>
  );
}

export default Visitas;
