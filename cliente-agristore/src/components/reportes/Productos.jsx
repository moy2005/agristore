import { Link } from 'react-router-dom';
import { numero, pesos, plural } from '../../lib/reportes/textos';
import Existencias from '../admin/Existencias.jsx';
import { Barra, Celda, Fila } from '../admin/Tabla.jsx';
import ListaDelReporte from './ListaDelReporte.jsx';
import Foto from '../ui/Foto.jsx';

const POCOS = 12;

export const FotoDeProducto = ({ imagen }) => <Celda de="foto">{imagen ? <Foto src={imagen} ancho={72} loading="lazy" /> : <i />}</Celda>;

export const NombreDeProducto = ({ id, nombre }) => (
  <Celda de="nombre">
    {id ? (
      <Link to={`/admin/productos/${id}`} className="fila__enlace">
        {nombre}
      </Link>
    ) : (
      <b>{nombre}</b>
    )}
  </Celda>
);

function Productos({ analisis }) {
  const { vendidos, enVenta, parteDe } = analisis;
  return (
    <>
      <div className="frase">
        {vendidos.length > POCOS ? (
          <>
            <b>{parteDe(POCOS)}%</b>
            <p>
              de lo vendido viene de solo {POCOS} productos, de los {numero(enVenta)} que tiene el catálogo.
            </p>
          </>
        ) : (
          <>
            <b>{vendidos.length}</b>
            <p>
              {vendidos.length === 1 ? 'producto se vendió' : 'productos se vendieron'}. El catálogo tiene {numero(enVenta)}.
            </p>
          </>
        )}
      </div>
      <ListaDelReporte
        titulo="Los que más ingresos dejan"
        tipo="mas-vendidos"
        columnas={[{ oculto: 'Lugar' }, { oculto: 'Foto' }, 'Producto', null, 'Ingresos', 'Piezas', 'Existencias']}
        filas={vendidos}
        todos="todos los vendidos"
      >
        {(p, i) => (
          <Fila key={p.id ?? p.nombre}>
            <Celda de="lugar">{i + 1}</Celda>
            <FotoDeProducto imagen={p.imagen} />
            <NombreDeProducto id={p.id} nombre={p.nombre} />
            <Barra valor={p.ingresos} maximo={vendidos[0].ingresos} />
            <Celda de="ingresos">{pesos(p.ingresos)}</Celda>
            <Celda de="piezas">
              {numero(p.piezas)}
              <span className="solo-lectores"> {plural(p.piezas, 'pieza', 'piezas').split(' ')[1]}</span>
            </Celda>
            <Celda de="existencias">{p.existencias === null ? 'Ya no se vende' : <Existencias stock={p.existencias} />}</Celda>
          </Fila>
        )}
      </ListaDelReporte>
    </>
  );
}

export default Productos;
