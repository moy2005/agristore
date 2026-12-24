import { useId, useRef, useState } from 'react';
import { mensajeDeError } from '../../lib/formato';
import { abrirFoto, TIPOS } from '../../lib/imagenes';
import { calcularRecorte, estiloDeRecorte } from '../../lib/recorte';
import Deslizador from '../ui/Deslizador.jsx';

const ZOOM_EXTRA = 2; // de 1 a 3 veces
const PASO_TECLA = 0.03;
const FLECHAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

// Foto de una categoría: elegirla (o soltarla encima), acercarla y arrastrarla dentro del marco.
// `foto` es la nueva y su encuadre; `guardada`, la dirección de la que ya tiene.
function Recorte({ foto, guardada, alElegir, alEncuadrar, alQuitar }) {
  const id = useId();
  const entrada = useRef(null);
  const marco = useRef(null);
  const [encima, setEncima] = useState(false);
  const [fallo, setFallo] = useState(null);
  const recorte = foto && calcularRecorte(foto);

  const elegir = async (archivo) => {
    if (!archivo) return;
    setFallo(null);
    try {
      alElegir({ ...(await abrirFoto(archivo)), zoom: 1, cx: 0.5, cy: 0.5 });
    } catch (error) {
      setFallo(mensajeDeError(error));
    }
  };

  // El centro se guarda ya dentro de los límites: así, al llegar a la orilla no queda recorrido muerto
  const encuadrar = (cambios) => {
    const r = calcularRecorte({ ...foto, ...cambios });
    alEncuadrar({ ...cambios, cx: r.x + r.w / 2, cy: r.y + r.h / 2 });
  };

  const alBajar = (e) => {
    if (!foto || e.button !== 0) return;
    const { clientX, clientY, currentTarget, pointerId } = e;
    const { width, height } = marco.current.getBoundingClientRect();
    const { cx, cy } = foto;
    currentTarget.setPointerCapture(pointerId);
    const alMover = (ev) => encuadrar({ cx: cx - ((ev.clientX - clientX) / width) * recorte.w, cy: cy - ((ev.clientY - clientY) / height) * recorte.h });
    const soltar = () => {
      currentTarget.removeEventListener('pointermove', alMover);
      currentTarget.removeEventListener('pointerup', soltar);
      currentTarget.removeEventListener('pointercancel', soltar);
    };
    currentTarget.addEventListener('pointermove', alMover);
    currentTarget.addEventListener('pointerup', soltar);
    currentTarget.addEventListener('pointercancel', soltar);
  };

  const alTeclear = (e) => {
    const [dx, dy] = FLECHAS[e.key] ?? [];
    if (dx === undefined) return;
    e.preventDefault();
    encuadrar({ cx: foto.cx + dx * PASO_TECLA, cy: foto.cy + dy * PASO_TECLA });
  };

  const pedir = () => entrada.current.click();

  return (
    <>
      <div
        className="recorte"
        data-encima={encima || undefined}
        data-con-foto={Boolean(foto) || undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setEncima(true);
        }}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setEncima(false)}
        onDrop={(e) => {
          e.preventDefault();
          setEncima(false);
          elegir(e.dataTransfer.files[0]);
        }}
        {...(foto && { role: 'group', tabIndex: 0, 'aria-label': 'Encuadre de la foto. Arrástrala o usa las flechas', onPointerDown: alBajar, onKeyDown: alTeclear })}
      >
        {foto && (
          <div className="recorte__marco" ref={marco}>
            <img src={foto.url} alt="" draggable="false" style={estiloDeRecorte(recorte)} />
          </div>
        )}
        {!foto && guardada && <img className="recorte__guardada" src={guardada} alt="Foto actual de la categoría" />}
        {!foto && !guardada && (
          <div className="recorte__vacio">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 16V5M7.5 9 12 4.5 16.5 9M4 15v4h16v-4" />
            </svg>
            <b>
              <span className="solo-ancho">Arrastra una foto aquí</span>
              <span className="solo-angosto">Sube una foto</span>
            </b>
            <p>JPG, PNG o WebP, hasta 8 MB</p>
            <button type="button" className="boton-contorno" onClick={pedir}>
              Elegir de tu equipo
            </button>
          </div>
        )}
      </div>
      {(foto || guardada) && (
        <div className="recorte__controles">
          {foto && (
            <>
              <label htmlFor={id}>Acercar</label>
              <Deslizador
                id={id}
                paso={1}
                valor={Math.round(((foto.zoom - 1) / ZOOM_EXTRA) * 100)}
                texto={`${foto.zoom.toFixed(1)} veces`}
                alMover={(v) => encuadrar({ zoom: 1 + (v / 100) * ZOOM_EXTRA, cx: foto.cx, cy: foto.cy })}
              />
            </>
          )}
          <button type="button" className="enlace" onClick={pedir}>
            Cambiar foto
          </button>
          <button type="button" className="enlace enlace--peligro" onClick={alQuitar}>
            Quitar
          </button>
        </div>
      )}
      {fallo && (
        <p className="nota-error" role="alert">
          {fallo}
        </p>
      )}
      <input
        ref={entrada}
        type="file"
        accept={TIPOS}
        hidden
        onChange={(e) => {
          elegir(e.target.files[0]);
          e.target.value = '';
        }}
      />
    </>
  );
}

export default Recorte;
