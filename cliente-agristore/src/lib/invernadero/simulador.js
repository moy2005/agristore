// Invernadero de ejemplo: guarda lo que se pidió, lo cumple con la inercia de un equipo real
// y calcula cómo responden las lecturas.

import { limitar } from '../escena/curvas';

const acercar = (actual, meta, paso) => (actual < meta ? Math.min(meta, actual + paso) : Math.max(meta, actual - paso));

export function crearSimulador(pedido = {}) {
  const orden = { ventana: false, riego: false, ventiladores: 0, ...pedido };
  const estado = { ventana: 0, agua: 0, humedo: 0, vel: 0, giro: 0 };
  let calor = 31;
  let humedad = 66;

  const metas = () => ({
    calor: 31 - 3 * estado.ventana - 4.3 * estado.vel,
    humedad: 66 - 6 * estado.ventana - 5.7 * estado.vel + 3 * estado.agua,
  });

  return {
    orden,
    estado,

    avanzar(dt) {
      estado.ventana = acercar(estado.ventana, orden.ventana ? 1 : 0, dt / 1.3);
      estado.agua = acercar(estado.agua, orden.riego ? 1 : 0, dt / 0.6);
      estado.vel = acercar(estado.vel, orden.ventiladores / 100, dt / 1.6);
      // La tierra se moja en segundos y se seca muy despacio
      estado.humedo = limitar(estado.humedo + dt * (orden.riego ? 0.3 : -0.012));
      estado.giro = (estado.giro + estado.vel * 13 * dt) % (Math.PI * 200);
      const m = metas();
      calor += (m.calor - calor) * Math.min(1, dt * 1.1);
      humedad += (m.humedad - humedad) * Math.min(1, dt * 1.1);
    },

    // Sin animaciones: se pasa directo al resultado
    asentar() {
      estado.ventana = orden.ventana ? 1 : 0;
      estado.agua = orden.riego ? 1 : 0;
      estado.vel = orden.ventiladores / 100;
      estado.humedo = Math.max(estado.humedo, estado.agua);
      const m = metas();
      calor = m.calor;
      humedad = m.humedad;
    },

    lecturas: () => ({
      temperatura: Math.round(calor),
      humedad: Math.round(humedad),
      suelo: Math.round(38 + 9 * estado.humedo),
    }),
  };
}
