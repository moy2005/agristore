import { Link } from 'react-router-dom';
import { formatoPrecio } from '../../lib/formato';
import { rutaDeProducto } from '../../lib/direcciones';
import Foto from '../ui/Foto.jsx';

// Lo que se compró. Quien administra lee «10 piezas»; quien compró, «10 ×»
export const ProductosDePedido = ({ items, titulo = 'Productos', conPiezas = false }) => (
  <>
    <h2>{titulo}</h2>
    <ul className="pedido__productos">
      {items.map((i) => (
        <li key={i.product}>
          {i.image ? <Foto src={i.image} ancho={84} loading="lazy" /> : <i />}
          <div>
            <h3>
              <Link to={rutaDeProducto({ _id: i.product, name: i.name })}>{i.name}</Link>
            </h3>
            <p>
              {i.quantity} {conPiezas && (i.quantity === 1 ? 'pieza ' : 'piezas ')}× {formatoPrecio(i.unitPrice)}
            </p>
          </div>
          <span className="precio">{formatoPrecio(i.subtotal)}</span>
        </li>
      ))}
    </ul>
  </>
);

export const EntregaDePedido = ({ direccion: d, correo }) => (
  <>
    <h2>Entrega</h2>
    <address>
      <b>{d.nombre}</b>, {d.telefono}
      {correo && (
        <>
          , <a href={`mailto:${correo}`}>{correo}</a>
        </>
      )}
      <br />
      {[d.calle, d.colonia].filter(Boolean).join(', ')}
      <br />
      {d.cp} {d.ciudad}, {d.estado}
      {d.referencias && (
        <>
          <br />
          Referencias: {d.referencias}
        </>
      )}
    </address>
  </>
);
