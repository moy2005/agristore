// "Compras y envíos" → "compras-y-envios": identificador para enlazar a una sección
export const ancla = (texto) =>
  texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
