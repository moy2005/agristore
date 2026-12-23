// Búsqueda tolerante para cuando el índice de texto no encuentra nada: el índice reduce las
// palabras a su raíz antes de quitar acentos, así que "hidroponia" no coincide con "hidroponía".

const VARIANTES = { a: 'aáàä', e: 'eéèë', i: 'iíìï', o: 'oóòö', u: 'uúùü', n: 'nñ' };

const sinAcentos = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Una expresión por palabra ("jalapeno" encuentra "jalapeño"). Los símbolos se escapan: el texto
// de quien busca nunca se interpreta como expresión regular.
export const palabrasSinAcentos = (texto) =>
    sinAcentos(texto)
        .split(/\s+/)
        .filter((palabra) => palabra.length > 1)
        .slice(0, 8)
        .map((palabra) => {
            const patron = [...palabra].map((c) => (VARIANTES[c] ? `[${VARIANTES[c]}]` : c.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&'))).join('');
            return new RegExp(patron, 'i');
        });
