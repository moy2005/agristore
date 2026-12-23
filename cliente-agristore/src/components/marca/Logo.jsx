// Logotipo de AgriStore: un brote de dos hojas. Sobre fondo oscuro cambia a lima y blanco.
export const HOJA_IZQUIERDA = 'M31 41C31 27 23 19 6 18C6 33 15 42 31 41Z';
export const HOJA_DERECHA = 'M33 33C33 19 41 10 58 9C58 25 49 34 33 33Z';

export function Brote({ claro = false, ...props }) {
  const color = claro ? '#fff' : '#1c7c3f';
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" {...props}>
      <path fill={claro ? '#c9ec7a' : '#5fb52e'} d={HOJA_IZQUIERDA} />
      <path fill={color} d={HOJA_DERECHA} />
      <path d="M32 58V34" stroke={color} strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

function Logo({ claro = false }) {
  return (
    <span className="logo" data-claro={claro || undefined}>
      <Brote claro={claro} className="logo__brote" />
      <span className="logo__nombre">AgriStore</span>
    </span>
  );
}

export default Logo;
