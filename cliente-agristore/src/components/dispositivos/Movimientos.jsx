import { ACCIONES, describirMovimiento } from '../../lib/invernadero/equipo';
import { formatoHora } from '../../lib/tiempo';
import '../../estilos/movimientos.css';

const Movimientos = ({ lista }) => (
  <ul className="movimientos">
    {lista.map((m) => (
      <li key={m._id}>
        <time dateTime={m.createdAt}>{formatoHora(m.createdAt)}</time>
        <b>{ACCIONES[m.accion]}</b>
        <span>{describirMovimiento(m)}</span>
        <em>{m.origen === 'panel' ? 'Desde tu cuenta' : 'En el equipo'}</em>
      </li>
    ))}
  </ul>
);

export default Movimientos;
