import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Estrellas from '../../components/producto/Estrellas.jsx';
import { useResenar } from '../../consultas/productos';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../lib/avisos';
import { formatoFecha, mensajeDeError } from '../../lib/formato';

const PALABRAS = ['', 'Mala', 'Regular', 'Buena', 'Muy buena', 'Excelente'];

function Formulario({ idProducto, anterior, alTerminar }) {
  const [rating, setRating] = useState(anterior?.rating ?? 0);
  const [comment, setComment] = useState(anterior?.comment ?? '');
  const [error, setError] = useState(null);
  const { mutate, isPending } = useResenar(idProducto);

  const enviar = (e) => {
    e.preventDefault();
    if (!rating) return setError('Elige de 1 a 5 estrellas');
    if (comment.trim().length < 3) return setError('Escribe qué te pareció el producto');
    setError(null);
    return mutate(
      { rating, comment: comment.trim() },
      {
        onSuccess: () => {
          toast.success(anterior ? 'Actualizamos tu reseña' : 'Gracias por tu reseña');
          alTerminar();
        },
        onError: (e2) => setError(mensajeDeError(e2, 'No pudimos guardar tu reseña. Inténtalo de nuevo')),
      },
    );
  };

  return (
    <form className="resenar" onSubmit={enviar} noValidate>
      <fieldset>
        <legend>Tu calificación</legend>
        {/* Botones de opción reales: se eligen con las flechas del teclado */}
        <div className="resenar__estrellas">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= rating ? 'llena' : undefined}>
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} />
              <span className="solo-lectores">
                {n} {n === 1 ? 'estrella' : 'estrellas'}
              </span>
              <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">
                <path d="M12 2.6l2.9 6 6.6.9-4.8 4.5 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z" />
              </svg>
            </label>
          ))}
          <span aria-hidden="true">{PALABRAS[rating]}</span>
        </div>
      </fieldset>
      <label>
        <span>Tu comentario</span>
        <textarea className="campo" rows={4} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
      </label>
      {error && (
        <p className="error-campo" role="alert">
          {error}
        </p>
      )}
      <div className="resenar__botones">
        <button type="submit" className="boton" disabled={isPending}>
          {isPending ? 'Guardando…' : 'Publicar reseña'}
        </button>
        <button type="button" className="enlace" onClick={alTerminar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function Resenas({ producto }) {
  const { user } = useAuth();
  const location = useLocation();
  const [escribiendo, setEscribiendo] = useState(false);
  const { reviews, rating, _id } = producto;
  const mia = user && reviews.find((r) => r.user === user.id);
  const cuantas = reviews.length;

  return (
    <section className="producto__franja" id="resenas" aria-labelledby="resenas-titulo">
      <div>
        <h2 id="resenas-titulo">Reseñas</h2>
        {cuantas > 0 && (
          <p className="resenas__promedio">
            <b>{rating}</b>
            <Estrellas valor={rating} tamano={24} />
            <span>
              {cuantas} {cuantas === 1 ? 'reseña' : 'reseñas'}
            </span>
          </p>
        )}
      </div>
      <div className="resenas">
        {cuantas === 0 && !escribiendo && (
          <div>
            <b>Este producto aún no tiene reseñas.</b>
            <p>Si ya lo usaste, cuéntales a otros productores cómo te funcionó.</p>
          </div>
        )}
        {cuantas > 0 && (
          <ul>
            {reviews.map((r) => (
              <li key={r._id}>
                <header>
                  <b>{r.userName || 'Cliente'}</b>
                  <Estrellas valor={r.rating} tamano={18} />
                  <time dateTime={r.createdAt}>{formatoFecha(r.createdAt)}</time>
                </header>
                <p>{r.comment}</p>
              </li>
            ))}
          </ul>
        )}
        {escribiendo ? (
          <Formulario idProducto={_id} anterior={mia} alTerminar={() => setEscribiendo(false)} />
        ) : !user ? (
          <Link to="/login" state={{ from: location }} className="enlace">
            {cuantas ? 'Entra para escribir una reseña' : 'Entra para escribir la primera'}
          </Link>
        ) : (
          user.role !== 'admin' && (
            <button type="button" className="enlace" onClick={() => setEscribiendo(true)}>
              {mia ? 'Cambiar mi reseña' : cuantas ? 'Escribir una reseña' : 'Escribir la primera'}
            </button>
          )
        )}
      </div>
    </section>
  );
}

export default Resenas;
