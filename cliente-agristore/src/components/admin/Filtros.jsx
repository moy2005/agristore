import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFiltros } from '../../hooks/useFiltros';
import { usePestanaVisible } from '../../hooks/usePestanaVisible';
import Icono from '../ui/Icono.jsx';

const ESPERA_MS = 300;

// Busca mientras se escribe
export function Buscar({ texto: etiqueta }) {
  const { leer, poner } = useFiltros();
  const q = leer('q') ?? '';
  const [texto, setTexto] = useState(q);
  const [visto, setVisto] = useState(q);
  const [enviado, setEnviado] = useState(q);
  const reloj = useRef(0);

  // La dirección cambió por otro lado (atrás, o quitar filtros): se muestra lo que dice
  if (q !== visto) {
    setVisto(q);
    if (q !== enviado) setTexto(q);
  }
  useEffect(() => () => clearTimeout(reloj.current), []);

  const buscar = (valor) => {
    clearTimeout(reloj.current);
    if (valor === q) return;
    setEnviado(valor);
    poner({ q: valor });
  };

  return (
    <form
      className="buscar"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        buscar(texto.trim());
      }}
    >
      <input
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={100}
        aria-label={etiqueta}
        placeholder={etiqueta}
        value={texto}
        onChange={(e) => {
          const { value } = e.target;
          setTexto(value);
          clearTimeout(reloj.current);
          reloj.current = setTimeout(() => buscar(value.trim()), ESPERA_MS);
        }}
      />
      <button type="submit" aria-label="Buscar">
        <Icono nombre="lupa" tamano={23} grosor={2.3} />
      </button>
    </form>
  );
}

// opciones: [[valor, texto, cuántos?], …]. El primero, sin valor, es «Todos»
export function Pestanas({ param, opciones, etiqueta }) {
  const { leer, con } = useFiltros();
  const actual = leer(param) ?? '';
  const barra = usePestanaVisible(actual);
  return (
    <nav className="pestanas" aria-label={etiqueta} ref={barra}>
      {opciones.map(([valor, texto, cuantos]) => (
        <Link key={valor} to={con({ [param]: valor })} replace preventScrollReset aria-current={actual === valor ? 'true' : undefined}>
          {texto}
          {cuantos > 0 && <b>{cuantos}</b>}
        </Link>
      ))}
    </nav>
  );
}
