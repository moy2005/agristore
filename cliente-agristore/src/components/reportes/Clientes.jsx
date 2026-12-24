import { Link } from 'react-router-dom';
import { enPeriodo, formatoCorto, numero, pesos } from '../../lib/reportes/textos';
import { Barra, Celda, Fila } from '../admin/Tabla.jsx';
import ListaDelReporte from './ListaDelReporte.jsx';

function Clientes({ datos }) {
  const { clientes, totales, periodo } = datos;
  return (
    <>
      <div className="frase">
        <b>
          {numero(totales.regresaron)} de {numero(totales.clientes)}
        </b>
        <p>
          {totales.regresaron === 1 ? 'cliente volvió' : 'clientes volvieron'} a comprar {enPeriodo(periodo.clave)}.
        </p>
      </div>
      <ListaDelReporte
        titulo="Quiénes compran más"
        tipo="compradores"
        columnas={[{ oculto: 'Lugar' }, 'Cliente', null, 'Total', 'Pedidos', 'Última compra']}
        filas={clientes}
        todos="todos"
      >
        {(c, i) => (
          <Fila key={c.id ?? i}>
            <Celda de="lugar">{i + 1}</Celda>
            <Celda de="nombre">
              {c.id ? (
                <Link to={`/admin/usuarios/${c.id}`} className="fila__enlace">
                  {c.nombre}
                </Link>
              ) : (
                <b>{c.nombre}</b>
              )}
            </Celda>
            <Barra valor={c.total} maximo={clientes[0].total} />
            <Celda de="ingresos">{pesos(c.total)}</Celda>
            <Celda de="pedidos">{numero(c.pedidos)}</Celda>
            <Celda de="fecha">
              <span className="solo-angosto">Última compra: </span>
              {formatoCorto(c.ultima)}
            </Celda>
          </Fila>
        )}
      </ListaDelReporte>
    </>
  );
}

export default Clientes;
