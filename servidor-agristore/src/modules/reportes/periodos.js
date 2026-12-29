// Meses y días con la hora del centro de México, que desde 2022 no cambia de horario (UTC−6).
// Sin esto, un pedido del 31 a las 8 de la noche contaría para el mes siguiente.
export const ZONA = 'America/Mexico_City';
const DESFASE_H = 6;

const inicioDe = (anio, mes, dia = 1) => new Date(Date.UTC(anio, mes, dia, DESFASE_H));

const partesDe = (fecha) => {
    const f = new Date(fecha.getTime() - DESFASE_H * 3_600_000);
    return { anio: f.getUTCFullYear(), mes: f.getUTCMonth(), dia: f.getUTCDate(), milis: f.getTime() % 86_400_000 };
};

export const anioDe = (fecha) => partesDe(fecha).anio;

// 2026-12
const claveDe = (anio, mes) => new Date(Date.UTC(anio, mes, 1)).toISOString().slice(0, 7);
// 2026-12-23
export const diaDe = (fecha) => new Date(fecha.getTime() - DESFASE_H * 3_600_000).toISOString().slice(0, 10);

const mesesDesde = (anio, mes, cuantos) => Array.from({ length: cuantos }, (_, i) => claveDe(anio, mes + i));

// Los últimos 12 meses terminan en el actual; un año en curso llega hasta el mes actual
export const periodoDe = (clave, ahora = new Date()) => {
    const hoy = partesDe(ahora);
    // En enero y febrero un año en curso casi no tiene qué comparar
    const elegido = clave ?? (hoy.mes >= 2 ? String(hoy.anio) : '12m');
    if (elegido === '12m') {
        const desde = inicioDe(hoy.anio, hoy.mes - 11);
        return { clave: elegido, desde, hasta: ahora, dias: [diaDe(desde), diaDe(ahora)], meses: mesesDesde(hoy.anio, hoy.mes - 11, 12), enCurso: true };
    }
    const anio = Number(elegido);
    const enCurso = anio === hoy.anio;
    const desde = inicioDe(anio, 0);
    const hasta = enCurso ? ahora : new Date(inicioDe(anio + 1, 0).getTime() - 1);
    return { clave: elegido, desde, hasta, dias: [diaDe(desde), diaDe(hasta)], meses: mesesDesde(anio, 0, enCurso ? hoy.mes + 1 : 12), enCurso };
};

// Este mes hasta ahora y el anterior hasta el mismo día y hora (si no tuvo ese día, hasta su final)
export const mesesComparables = (ahora = new Date()) => {
    const { anio, mes, dia, milis } = partesDe(ahora);
    const inicio = inicioDe(anio, mes);
    const mismoMomento = new Date(inicioDe(anio, mes - 1, dia).getTime() + milis);
    return {
        actual: { desde: inicio, hasta: ahora },
        anterior: { desde: inicioDe(anio, mes - 1), hasta: mismoMomento < inicio ? mismoMomento : new Date(inicio.getTime() - 1) },
    };
};
