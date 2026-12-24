import { useState } from 'react';
import { textoAlcanza, URGE_DIAS } from '../../lib/reportes/analisis';
import { numero, pesos, plural } from '../../lib/reportes/textos';
import Existencias from '../admin/Existencias.jsx';
import { Celda, Fila } from '../admin/Tabla.jsx';
import Segmento from '../ui/Segmento.jsx';
import Cifras from './Cifras.jsx';
import ListaDelReporte from './ListaDelReporte.jsx';
import { FotoDeProducto, NombreDeProducto } from './Productos.jsx';

// Cuánto dura lo que hay. La barra se llena con 90 días, el mismo tiempo con que se calcula
const Duracion = ({ producto, dias }) => (
  <i className="barra barra--duracion" aria-hidden="true" data-urge={producto.existencias === 0 || producto.alcanza <= URGE_DIAS || undefined}>
    <i style={{ width: `${Math.min(1, (producto.alcanza ?? 0) / dias) * 100}%` }} />
  </i>
);

function Inventario({ datos, analisis }) {
  const [ver, setVer] = useState('porSurtir');
  const { diasDeRitmo, pocas } = datos;
  const { inventario, enVenta } = analisis;
  const seAcaban = inventario.porSurtir.filter((p) => p.existencias > 0 && p.alcanza !== null && p.alcanza <= URGE_DIAS).length;

  const vistas = {
    porSurtir: ['Qué surtir primero', `Arriba, lo que se acaba antes si se sigue vendiendo como en los últimos ${diasDeRitmo} días.`, 'Todo se vende sin que falte nada. No hay qué surtir.'],
    sinVentas: ['Sin ventas recientes', `Nadie los ha comprado en los últimos ${diasDeRitmo} días. Arriba, los que tienen más dinero detenido.`, `Todos los productos se vendieron en los últimos ${diasDeRitmo} días.`],
    todos: ['Todo el inventario', 'De menor a mayor existencia.', 'Todavía no hay productos.'],
  };
  const [titulo, nota, vacio] = vistas[ver];
  const filas = inventario[ver];

  return (
    <>
      <Cifras
        datos={[
          ['Valor del inventario', pesos(inventario.valor), 'a precio de venta'],
          ['Por agotarse', numero(inventario.agotandose), `con ${pocas} piezas o menos`],
          [`Se acaban en ${URGE_DIAS} días`, numero(seAcaban), 'al ritmo de venta actual'],
          ['Sin ventas', numero(inventario.sinVentas.length), `en ${diasDeRitmo} días, de ${plural(enVenta, 'producto', 'productos')}`],
        ]}
      />
      <div className="reporte__elegir">
        <Segmento
          etiqueta="Qué productos ver"
          opciones={[
            ['porSurtir', 'Por surtir'],
            ['sinVentas', 'Sin ventas'],
            ['todos', 'Todos'],
          ]}
          valor={ver}
          alCambiar={setVer}
        />
      </div>
      {filas.length === 0 ? (
        <p className="consultado">{vacio}</p>
      ) : (
        <ListaDelReporte
          key={ver}
          titulo={titulo}
          nota={nota}
          tipo="inventario"
          columnas={[{ oculto: 'Foto' }, 'Producto', 'Existencias', `Vendidas en ${diasDeRitmo} días`, null, 'Alcanza para']}
          filas={filas}
          todos="todos"
        >
          {(p) => (
            <Fila key={p.id}>
              <FotoDeProducto imagen={p.imagen} />
              <NombreDeProducto id={p.id} nombre={p.nombre} />
              <Celda de="existencias">
                <Existencias stock={p.existencias} />
              </Celda>
              <Celda de="recientes">{numero(p.recientes)}</Celda>
              <Duracion producto={p} dias={diasDeRitmo} />
              <Celda de="alcanza">
                {(p.alcanza !== null || p.existencias === 0) && <span className="solo-angosto">Alcanza </span>}
                <span className="alcanza">{textoAlcanza(p)}</span>
              </Celda>
            </Fila>
          )}
        </ListaDelReporte>
      )}
    </>
  );
}

export default Inventario;
