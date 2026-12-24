import { Link } from 'react-router-dom';
import Encabezado from '../../components/admin/Encabezado.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import { usePendientes } from '../../consultas/admin';
import { useAuth } from '../../context/AuthContext';

const PENDIENTES = [
  ['pedidos', '/admin/pedidos?estado=pagado', ['pedido por enviar', 'pedidos por enviar'], 'Ver pedidos'],
  ['mensajes', '/admin/mensajes?leidos=no', ['mensaje sin leer', 'mensajes sin leer'], 'Leer mensajes'],
  ['porAgotarse', '/admin/productos?ver=agotarse', ['producto por agotarse', 'productos por agotarse'], 'Ver productos'],
];

function InicioPage() {
  const { user } = useAuth();
  const consulta = usePendientes();
  return (
    <>
      <Encabezado titulo={`Hola, ${user.realName}`} nota="Esto es lo que está pendiente" />
      <Consultado consulta={consulta}>
        {(datos) => (
          <div className="pendientes">
            {PENDIENTES.map(([clave, a, [uno, varios], accion]) => (
              <Link key={clave} to={a}>
                <b>{datos[clave]}</b>
                <span>{datos[clave] === 1 ? uno : varios}</span>
                <em>{accion}</em>
              </Link>
            ))}
          </div>
        )}
      </Consultado>
    </>
  );
}

export default InicioPage;
