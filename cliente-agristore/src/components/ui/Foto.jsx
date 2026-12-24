import { fotoDe, fotosDe } from '../../lib/fotos';

/**
 * Foto de un producto o una categoría en el tamaño que hace falta.
 * - ancho: lo que mide en pantalla, en píxeles; `sizes` si cambia con la ventana.
 */
const Foto = ({ src, ancho, alto = ancho, sizes = `${ancho}px`, alt = '', ...props }) => (
  <img src={fotoDe(src, 640)} srcSet={fotosDe(src)} sizes={sizes} width={ancho} height={alto} alt={alt} {...props} />
);

export default Foto;
