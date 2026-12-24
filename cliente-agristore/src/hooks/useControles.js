import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { enviarComandoRequest } from '../api/iot';
import { claveEstado, claveMovimientos } from '../consultas/dispositivos';
import { toast } from '../lib/avisos';
import { mensajeDeError } from '../lib/formato';
import { aPwm, controlesDe } from '../lib/invernadero/equipo';

const GRACIA_MS = 10_000; // un reporte que salió antes de que el equipo obedeciera no cuenta como negativa
const SIN_RESPUESTA_MS = 45_000;
const NOMBRES = { ventana: 'La ventana no confirmó', riego: 'El riego no confirmó', ventiladores: 'Los ventiladores no confirmaron' };

// Comandos, en orden, para llegar a lo que se pidió
const comandosPara = {
  ventana: (abierta) => [['servo', abierta ? 'abrir' : 'cerrar']],
  riego: (activo) => [['riego', activo ? 'activar' : 'desactivar']],
  ventiladores: ({ activo, velocidad }, actual) => {
    if (!activo) return [['ventilador', 'apagar']];
    return [...(actual.activo ? [] : [['ventilador', 'encender']]), ...(velocidad === undefined ? [] : [['velocidad', String(aPwm(velocidad))]])];
  },
};

const seCumplio = (control, pedido, reportado) => {
  if (control !== 'ventiladores') return pedido === reportado;
  if (pedido.activo !== reportado.activo) return false;
  return !pedido.activo || pedido.velocidad === undefined || Math.abs(pedido.velocidad - reportado.velocidad) <= 2;
};

// Controles del equipo. Lo que se pide se muestra enseguida como «en camino» y se da por hecho solo cuando
// el equipo lo reporta. `pendientes[control]`: { valor, enviadoEn (hora del servidor), desde (hora de aquí) }
export function useControles(mac, estado) {
  const cliente = useQueryClient();
  const [pendientes, setPendientes] = useState({});
  const hayPendientes = Object.keys(pendientes).length > 0;

  const soltar = useCallback((control, valor) => {
    setPendientes((p) => {
      if (!p[control] || (valor !== undefined && p[control].valor !== valor)) return p; // ya se pidió otra cosa
      const { [control]: _listo, ...otros } = p;
      return otros;
    });
  }, []);

  useEffect(() => {
    if (!hayPendientes) return undefined;
    const revisar = () => {
      const ultimo = cliente.getQueryData(claveEstado(mac));
      const reportado = controlesDe(ultimo);
      const reportadoEn = ultimo ? new Date(ultimo.updatedAt).getTime() : 0;
      for (const [control, { valor, enviadoEn, desde }] of Object.entries(pendientes)) {
        if (!enviadoEn) continue; // el servidor aún no responde
        const nuevo = reportadoEn > enviadoEn;
        if (nuevo && seCumplio(control, valor, reportado[control])) soltar(control, valor);
        else if ((nuevo && reportadoEn - enviadoEn > GRACIA_MS) || Date.now() - desde > SIN_RESPUESTA_MS) {
          soltar(control, valor);
          toast.warning(`${NOMBRES[control]} el cambio. Revisa el equipo.`, { grupo: control });
        }
      }
    };
    const reloj = setInterval(revisar, 400);
    return () => clearInterval(reloj);
  }, [hayPendientes, pendientes, cliente, mac, soltar]);

  const reportado = controlesDe(estado);
  const mostrado = {
    ventana: pendientes.ventana?.valor ?? reportado.ventana,
    riego: pendientes.riego?.valor ?? reportado.riego,
    ventiladores: { ...reportado.ventiladores, ...pendientes.ventiladores?.valor },
  };

  const pedir = async (control, valor) => {
    const comandos = comandosPara[control](valor, mostrado.ventiladores);
    setPendientes((p) => ({ ...p, [control]: { valor, desde: Date.now() } }));
    try {
      let respuesta;
      for (const [tipo, comando] of comandos) respuesta = await enviarComandoRequest(mac, tipo, comando);
      const enviadoEn = new Date(respuesta.data.enviadoEn).getTime();
      setPendientes((p) => (p[control]?.valor === valor ? { ...p, [control]: { ...p[control], enviadoEn } } : p));
      cliente.invalidateQueries({ queryKey: claveMovimientos(mac) });
    } catch (error) {
      soltar(control, valor);
      toast.error(mensajeDeError(error, 'No se pudo enviar el cambio. Revisa tu conexión.'), { grupo: control });
    }
  };

  return { mostrado, enCamino: pendientes, pedir };
}
