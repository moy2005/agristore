/* eslint-disable react/prop-types */
import { FaMinus, FaPlus } from 'react-icons/fa';

export default function SelectorCantidad({ valor, max, onChange, etiqueta = 'Cantidad' }) {
    const tope = Math.max(1, Math.min(100, max ?? 100));
    return (
        <div className="tienda-cantidad" role="group" aria-label={etiqueta}>
            <button type="button" onClick={() => onChange(valor - 1)} disabled={valor <= 1} aria-label="Quitar uno">
                <FaMinus aria-hidden="true" />
            </button>
            <input
                type="number"
                inputMode="numeric"
                min={1}
                max={tope}
                value={valor}
                aria-label={etiqueta}
                onChange={(e) => onChange(Math.min(tope, Math.max(1, Math.trunc(Number(e.target.value)) || 1)))}
            />
            <button type="button" onClick={() => onChange(valor + 1)} disabled={valor >= tope} aria-label="Agregar uno">
                <FaPlus aria-hidden="true" />
            </button>
        </div>
    );
}
