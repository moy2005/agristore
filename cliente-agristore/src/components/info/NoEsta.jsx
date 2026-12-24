import { Link } from 'react-router-dom';
import { useListaDeEquipos } from '../../consultas/dispositivos';

// Lo que se buscó no existe o no es de esta cuenta: reintentar no serviría, se ofrece a dónde ir
const NoEsta = ({ titulo, texto, a, enlace }) => (
  <>
    <h1>{titulo}</h1>
    <p>{texto}</p>
    <Link to={a} className="boton">
      {enlace}
    </Link>
  </>
);

export const EquipoNoEsta = () => {
  const [nombre, a] = useListaDeEquipos();
  const deAdmin = a.startsWith('/admin');
  return (
    <NoEsta
      titulo={deAdmin ? 'No encontramos este equipo' : 'Este equipo no está en tu cuenta'}
      texto="Puede que lo hayas quitado o que el código sea de otro."
      a={a}
      enlace={`Ver ${nombre.toLowerCase()}`}
    />
  );
};

export const PedidoNoEsta = () => (
  <NoEsta titulo="No encontramos este pedido" texto="Revisa que la dirección esté completa y que hayas entrado con la cuenta con la que compraste." a="/cuenta/pedidos" enlace="Ver mis pedidos" />
);

export default NoEsta;
