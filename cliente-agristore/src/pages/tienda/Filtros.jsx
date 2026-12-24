import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import Interruptor from '../../components/ui/Interruptor.jsx';
import { rutaDeCategoria } from '../../lib/direcciones';
import { conCambios } from './filtros';

// Se aplica al salir del campo o con Enter, no en cada tecla
function CampoPrecio({ etiqueta, vacio, valor = '', alCambiar }) {
  const [texto, setTexto] = useState(valor);
  const aplicar = () => {
    const limpio = Number(texto) > 0 ? String(Number(texto)) : '';
    setTexto(limpio);
    if (limpio !== valor) alCambiar(limpio);
  };
  return (
    <label>
      <span>{etiqueta}</span>
      <input
        className="campo"
        inputMode="decimal"
        placeholder={vacio}
        maxLength={9}
        value={texto}
        onChange={(e) => setTexto(e.target.value.replace(/[^\d.]/g, ''))}
        onBlur={aplicar}
        onKeyDown={(e) => e.key === 'Enter' && aplicar()}
      />
    </label>
  );
}

function Filtros({ params, filtros, categorias, alCambiar }) {
  const id = useId();
  const aCategoria = (c) => ({ pathname: c._id ? rutaDeCategoria(c) : '/catalog', search: conCambios(params, {}).toString() });
  const opciones = [{ _id: undefined, name: 'Todas' }, ...categorias];

  // Si los precios quedan al revés, se acomodan de menor a mayor
  const cambiarPrecio = (cambio) => {
    const { minPrice, maxPrice } = { ...filtros, ...cambio };
    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) alCambiar({ minPrice: maxPrice, maxPrice: minPrice });
    else alCambiar(cambio);
  };

  return (
    <div className="filtros">
      <section aria-labelledby={`${id}-c`}>
        <h2 id={`${id}-c`}>Categorías</h2>
        <ul className="filtros__categorias">
          {opciones.map((c) => (
            <li key={c._id ?? 'todas'}>
              <Link to={aCategoria(c)} preventScrollReset aria-current={filtros.category === c._id ? 'true' : undefined}>
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby={`${id}-p`}>
        <h2 id={`${id}-p`}>Precio</h2>
        <div className="filtros__precio">
          <CampoPrecio
            key={`min${filtros.minPrice}`}
            etiqueta="Desde"
            vacio="$0"
            valor={filtros.minPrice}
            alCambiar={(minPrice) => cambiarPrecio({ minPrice })}
          />
          <CampoPrecio
            key={`max${filtros.maxPrice}`}
            etiqueta="Hasta"
            vacio="Sin límite"
            valor={filtros.maxPrice}
            alCambiar={(maxPrice) => cambiarPrecio({ maxPrice })}
          />
        </div>
      </section>

      <section aria-label="Disponibilidad">
        <Interruptor activo={filtros.inStock === 'true'} alCambiar={(si) => alCambiar({ inStock: si && 'true' })}>
          Solo disponibles
        </Interruptor>
        <Interruptor activo={filtros.onSale === 'true'} alCambiar={(si) => alCambiar({ onSale: si && 'true' })}>
          En oferta
        </Interruptor>
      </section>
    </div>
  );
}

export default Filtros;
