import { formatoDiaHora } from '../../lib/tiempo';
import '../../estilos/seguimiento.css';

const PASOS = [
  ['pagado', 'Pagado'],
  ['enviado', 'Enviado'],
  ['entregado', 'Entregado'],
];

const Brote = () => (
  <svg viewBox="-28 -48 56 48" aria-hidden="true">
    <path d="M0 0V-22" stroke="#1c7c3f" strokeWidth="6" strokeLinecap="round" />
    <path fill="#5fb52e" d="M-1-15C-1-29-9-37-26-38C-26-23-17-14-1-15Z" />
    <path fill="#1c7c3f" d="M1-23C1-37 9-46 26-47C26-31 17-22 1-23Z" />
  </svg>
);

// Los pasos del pedido sobre un tallo: cada uno que se cumple echa sus dos hojas.
// Con `nace`, la primera brota al llegar (pedido recién hecho).
function Seguimiento({ historial, nace = false }) {
  const cuando = Object.fromEntries(historial.map((h) => [h.estado, h.fecha]));
  return (
    <ol className="seguimiento" data-nace={nace || undefined} aria-label="Seguimiento">
      {PASOS.map(([estado, texto]) => (
        <li key={estado} data-hecho={Boolean(cuando[estado]) || undefined}>
          <span className="seguimiento__brote">{cuando[estado] && <Brote />}</span>
          <i />
          <b>{texto}</b>
          <span>{cuando[estado] ? formatoDiaHora(cuando[estado]) : 'Pendiente'}</span>
        </li>
      ))}
    </ol>
  );
}

export default Seguimiento;
