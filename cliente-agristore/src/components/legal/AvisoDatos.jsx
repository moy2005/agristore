import { useResponsable } from '../../consultas/contenido';
import '../../estilos/aviso-datos.css';

const PARA = {
  cuenta: ['tu nombre, correo, teléfono y contraseña', 'crear tu cuenta, reconocerte al entrar y avisarte de tus pedidos'],
  pedido: ['el nombre, el teléfono y la dirección de quien recibe', 'entregar tu pedido, darle seguimiento y atender aclaraciones'],
  contacto: ['tu nombre, correo, teléfono y mensaje', 'responderte'],
};

export const EnOtraPestana = ({ a, children }) => (
  <a href={a} target="_blank" rel="noopener">
    {children}
    <span className="solo-lectores"> (se abre en otra pestaña)</span>
  </a>
);

// Aviso de privacidad simplificado, en el mismo formulario donde se piden los datos
function AvisoDatos({ de }) {
  const responsable = useResponsable();
  const [datos, finalidad] = PARA[de];
  return (
    <details className="aviso-datos">
      <summary>Cómo cuidamos tus datos</summary>
      <p>
        {responsable ? `${responsable.nombre}, con domicilio en ${responsable.domicilio}, es responsable de tus datos.` : 'AgriStore es responsable de tus datos.'} Usamos {datos} para {finalidad}. No los
        vendemos ni los usamos para publicidad.
      </p>
      <p>
        Puedes verlos, corregirlos, cancelarlos u oponerte a su uso cuando quieras. Lee el <EnOtraPestana a="/privacidad">aviso de privacidad completo</EnOtraPestana>.
      </p>
    </details>
  );
}

export default AvisoDatos;
