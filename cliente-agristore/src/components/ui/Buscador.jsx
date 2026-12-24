import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProductsRequest } from '../../api/products';
import { rutaDeProducto } from '../../lib/direcciones';
import { formatoPrecio } from '../../lib/formato';
import { precioVigente } from '../../lib/precios';
import Icono from './Icono.jsx';
import Foto from './Foto.jsx';
import '../../estilos/buscador.css';

const ESPERA_MS = 180;
const MAXIMO = 6;

// Buscador con sugerencias. Enter o la lupa llevan al catálogo; las flechas recorren la lista.
// `variante`: cabecera, portada, menu o catalogo. `inicial` es lo que ya se buscó.
// `alNavegar` avisa cuando se abandona la página.
function Buscador({ variante = 'cabecera', inicial = '', alNavegar }) {
  const navigate = useNavigate();
  const id = useId();
  const raiz = useRef(null);
  const [texto, setTexto] = useState(inicial);
  const [resultado, setResultado] = useState({ termino: '', productos: [] });
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(-1);

  const termino = texto.trim();
  const vigente = termino !== '' && resultado.termino === termino;
  const productos = vigente ? resultado.productos : [];
  const visible = abierto && vigente;

  useEffect(() => {
    if (termino.length < 2) return undefined;
    const control = new AbortController();
    const reloj = setTimeout(async () => {
      try {
        const { data } = await getProductsRequest({ q: termino, page: 1, limit: MAXIMO }, { signal: control.signal });
        setResultado({ termino, productos: data });
        setActivo(-1);
      } catch {
        // Sin sugerencias se puede buscar igual: Enter abre el catálogo
      }
    }, ESPERA_MS);
    return () => {
      clearTimeout(reloj);
      control.abort();
    };
  }, [termino]);

  useEffect(() => {
    if (!abierto) return undefined;
    const alPulsarFuera = (e) => !raiz.current?.contains(e.target) && setAbierto(false);
    document.addEventListener('pointerdown', alPulsarFuera);
    return () => document.removeEventListener('pointerdown', alPulsarFuera);
  }, [abierto]);

  const irA = (ruta) => {
    setAbierto(false);
    if (variante !== 'catalogo') setTexto('');
    navigate(ruta);
    alNavegar?.();
  };

  const buscar = (e) => {
    e.preventDefault();
    if (visible && productos[activo]) irA(rutaDeProducto(productos[activo]));
    else irA(termino ? `/catalog?q=${encodeURIComponent(termino)}` : '/catalog');
  };

  const alPresionarTecla = (e) => {
    if (e.key === 'Escape' && abierto) {
      e.preventDefault();
      setAbierto(false);
    }
    if (!visible || !productos.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    // -1 es el propio campo: la lista da la vuelta pasando por él
    const total = productos.length + 1;
    const paso = e.key === 'ArrowDown' ? 1 : -1;
    setActivo((actual) => ((actual + 1 + paso + total) % total) - 1);
  };

  return (
    <form
      className={`buscador buscador--${variante}`}
      role="search"
      ref={raiz}
      onSubmit={buscar}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget && setAbierto(false)}
    >
      <input
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={100}
        role="combobox"
        aria-label="Buscar productos"
        aria-expanded={visible}
        aria-controls={`${id}-lista`}
        aria-autocomplete="list"
        aria-activedescendant={visible && activo >= 0 ? `${id}-${activo}` : undefined}
        placeholder="¿Qué estás buscando?"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setAbierto(true);
        }}
        onFocus={() => setAbierto(true)}
        onKeyDown={alPresionarTecla}
      />
      <button type="submit" className="buscador__lupa" aria-label="Buscar">
        <Icono nombre="lupa" tamano={25} grosor={2.3} />
      </button>

      {visible && (
        <div className="buscador__lista">
          <ul id={`${id}-lista`} role="listbox" aria-label="Productos encontrados">
            {productos.map((p, i) => (
              <li
                key={p._id}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === activo}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => irA(rutaDeProducto(p))}
              >
                {p.images?.[0] ? <Foto src={p.images[0]} ancho={52} /> : <span className="buscador__sin-foto" />}
                <span>{p.name}</span>
                <span className="precio">{formatoPrecio(precioVigente(p))}</span>
              </li>
            ))}
          </ul>
          {productos.length === 0 && <p role="status">No encontramos «{termino}». Prueba con otra palabra.</p>}
        </div>
      )}
    </form>
  );
}

export default Buscador;
