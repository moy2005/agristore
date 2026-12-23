import { useState } from 'react';
import Icono from '../ui/Icono.jsx';
import '../../estilos/cantidad.css';

const MAXIMO = 100; // por producto y pedido, igual que el servidor

// − 1 +, con el número editable. Lo escrito se acomoda entre 1 y lo que hay.
function Cantidad({ valor, max = MAXIMO, alCambiar, etiqueta = 'Cantidad' }) {
  const tope = Math.max(1, Math.min(MAXIMO, max));
  const [borrador, setBorrador] = useState(null); // lo que se está escribiendo

  const aplicar = () => {
    const numero = Math.trunc(Number(borrador));
    if (borrador && numero >= 1) alCambiar(Math.min(tope, numero));
    setBorrador(null);
  };

  return (
    <div className="cantidad" role="group" aria-label={etiqueta}>
      <button type="button" onClick={() => alCambiar(valor - 1)} disabled={valor <= 1} aria-label="Quitar uno">
        <Icono nombre="menos" tamano={18} grosor={3} />
      </button>
      <input
        inputMode="numeric"
        maxLength={3}
        aria-label={etiqueta}
        value={borrador ?? valor}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setBorrador(e.target.value.replace(/\D/g, ''))}
        onBlur={() => borrador !== null && aplicar()}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          if (borrador !== null) aplicar();
        }}
      />
      <button type="button" onClick={() => alCambiar(valor + 1)} disabled={valor >= tope} aria-label="Agregar uno">
        <Icono nombre="mas" tamano={18} grosor={3} />
      </button>
    </div>
  );
}

export default Cantidad;
