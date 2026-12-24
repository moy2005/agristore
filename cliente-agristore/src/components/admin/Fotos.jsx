import { useRef, useState } from 'react';
import { useOrden } from '../../hooks/useOrden';
import { mensajeDeError } from '../../lib/formato';
import { abrirFoto, prepararFoto, subirFoto, TIPOS } from '../../lib/imagenes';
import Icono from '../ui/Icono.jsx';
import Foto from '../ui/Foto.jsx';

const MAXIMO = 10;

const subirUna = async (archivo) => {
  const foto = await abrirFoto(archivo);
  try {
    return await subirFoto(await prepararFoto(foto), 'productos');
  } finally {
    foto.soltar();
  }
};

// Fotos de un producto: se suben al elegirlas y se ordenan arrastrándolas. `alCambiar` recibe una función
// que transforma la lista actual, porque pueden terminar de subir mientras se quita u ordena otra.
function Fotos({ fotos, alCambiar, alSubir }) {
  const [subiendo, setSubiendo] = useState(0);
  const [fallo, setFallo] = useState(null);
  const [encima, setEncima] = useState(false);
  const entrada = useRef(null);
  const { ordenados, lista, asa, arrastrando, dicho } = useOrden(fotos, (url) => url, (ids) => alCambiar(() => ids), { rejilla: true });

  const agregar = async (archivos) => {
    const elegidos = [...archivos].slice(0, MAXIMO - fotos.length);
    if (!elegidos.length) return;
    setFallo(null);
    setSubiendo(elegidos.length);
    alSubir(true);
    // De una en una, para que queden en el orden en que se eligieron
    for (const archivo of elegidos) {
      try {
        const url = await subirUna(archivo);
        alCambiar((actuales) => [...actuales, url]);
      } catch (error) {
        setFallo(mensajeDeError(error, 'La foto no se subió. Revisa tu conexión e inténtalo de nuevo'));
        break;
      } finally {
        setSubiendo((n) => n - 1);
      }
    }
    setSubiendo(0);
    alSubir(false);
  };

  return (
    <>
      <ul className="fotos" ref={lista}>
        {ordenados.map((url, i) => (
          <li key={url} data-orden={url} data-arrastrando={arrastrando === url || undefined}>
            <button {...asa(url, `la foto ${i + 1}`)} className="fotos__asa">
              <Foto src={url} ancho={148} draggable="false" />
            </button>
            {i === 0 && <em>Principal</em>}
            <button type="button" className="fotos__quitar" aria-label={`Quitar la foto ${i + 1}`} onClick={() => alCambiar((actuales) => actuales.filter((u) => u !== url))}>
              <Icono nombre="cerrar" tamano={18} grosor={2.4} />
            </button>
          </li>
        ))}
        {(fotos.length < MAXIMO || subiendo > 0) && (
          <li>
            <button
              type="button"
              className="fotos__agregar"
              data-encima={encima || undefined}
              disabled={subiendo > 0}
              onClick={() => entrada.current.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setEncima(true);
              }}
              onDragLeave={() => setEncima(false)}
              onDrop={(e) => {
                e.preventDefault();
                setEncima(false);
                agregar(e.dataTransfer.files);
              }}
            >
              {subiendo > 0 ? 'Subiendo…' : 'Agregar foto'}
            </button>
          </li>
        )}
      </ul>
      <input
        ref={entrada}
        type="file"
        accept={TIPOS}
        multiple
        hidden
        onChange={(e) => {
          agregar(e.target.files);
          e.target.value = '';
        }}
      />
      <p className="nota">La primera es la que sale en el catálogo. Arrástralas para cambiar el orden.</p>
      {fallo && (
        <p className="nota-error" role="alert">
          {fallo}
        </p>
      )}
      <span className="solo-lectores" aria-live="polite">
        {dicho}
      </span>
    </>
  );
}

export default Fotos;
