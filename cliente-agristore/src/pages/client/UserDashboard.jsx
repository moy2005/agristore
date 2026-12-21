import { useCallback, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { toast } from "react-toastify";
import "../../styles/IoT.css";
import { useAuth } from "../../context/AuthContext";
import {
  getUltimoEstadoRequest,
  enviarComandoRequest,
  getDispositivosUsuarioRequest,
  generarClaveDispositivoRequest,
} from "../../api/iot";

// Cada cuánto se consulta el último estado (solo con la pestaña visible)
const INTERVALO_MS = 3000;
// Si el dispositivo no reporta en este tiempo, se muestra como sin conexión
const EN_LINEA_MS = 2 * 60 * 1000;

const UserDashboard = () => {
  const { macAddress } = useParams();
  const { user } = useAuth();
  const [datosSensores, setDatosSensores] = useState({
    humedad: null,
    humedadSuelo: null,
    temperatura: null,
    ventanaAbierta: null,
    riegoActivo: null,
    ventiladorActivo: null,
    ventiladorVelocidad: null,
  });
  const [ultimaActualizacion, setUltimaActualizacion] = useState(null);
  const [ahora, setAhora] = useState(() => Date.now());
  const [enviando, setEnviando] = useState(false);
  const [velocidad, setVelocidad] = useState(null);
  const [dispositivo, setDispositivo] = useState(null);
  const [claveNueva, setClaveNueva] = useState(null);
  const [lastCommands, setLastCommands] = useState({
    servo: null,
    riego: null,
    ventilador: null,
    velocidad: null,
  });

  const obtenerDatosSensores = useCallback(async () => {
    try {
      const { data } = await getUltimoEstadoRequest(macAddress);
      setDatosSensores({
        humedad: data.humedad,
        humedadSuelo: data.humedadSuelo,
        temperatura: data.temperatura,
        ventanaAbierta: data.ventanaAbierta,
        riegoActivo: data.riegoActivo,
        ventiladorActivo: data.ventiladorActivo,
        ventiladorVelocidad: data.ventiladorVelocidad,
      });
      setUltimaActualizacion(data.updatedAt ? new Date(data.updatedAt).getTime() : null);
    } catch (error) {
      if (error.response?.status !== 404) console.error("Error al obtener los datos de los sensores:", error);
    } finally {
      setAhora(Date.now());
    }
  }, [macAddress]);

  // Consulta periódica del último estado, en pausa mientras la pestaña está oculta
  useEffect(() => {
    if (!macAddress) return;
    obtenerDatosSensores();
    const intervalId = setInterval(() => {
      if (!document.hidden) obtenerDatosSensores();
    }, INTERVALO_MS);
    return () => clearInterval(intervalId);
  }, [macAddress, obtenerDatosSensores]);

  // Datos del dispositivo (id y si ya tiene clave)
  useEffect(() => {
    if (!macAddress || !user?.id) return;
    getDispositivosUsuarioRequest(user.id)
      .then(({ data }) => setDispositivo(data.find((d) => d.macAddress === macAddress) ?? null))
      .catch(() => setDispositivo(null));
  }, [macAddress, user?.id]);

  const enLinea = ultimaActualizacion !== null && ahora - ultimaActualizacion < EN_LINEA_MS;

  // Envía el comando por el API; el historial lo registra el servidor
  const publicarMensaje = async (tipo, comando) => {
    const comandoStr = String(comando);
    setEnviando(true);
    try {
      await enviarComandoRequest(macAddress, tipo, comandoStr);
      setLastCommands((prev) => ({ ...prev, [tipo === "velocidad" ? "velocidad" : tipo]: comandoStr }));
      obtenerDatosSensores();
    } catch (error) {
      const data = error.response?.data;
      const mensaje = Array.isArray(data) ? data[0] : data?.message;
      toast.error(mensaje || "No se pudo enviar el comando");
    } finally {
      setEnviando(false);
    }
  };

  const generarClave = async () => {
    if (!dispositivo) return;
    if (dispositivo.hasKey && !window.confirm("El dispositivo ya tiene una clave. Si generas otra, la anterior deja de funcionar. ¿Continuar?")) return;
    try {
      const { data } = await generarClaveDispositivoRequest(dispositivo._id);
      setClaveNueva(data.clave);
      setDispositivo((prev) => ({ ...prev, hasKey: true, keyPrefix: data.prefijo }));
    } catch {
      toast.error("No se pudo generar la clave");
    }
  };

  const copiarClave = async () => {
    try {
      await navigator.clipboard.writeText(claveNueva);
      toast.success("Clave copiada");
    } catch {
      toast.error("No se pudo copiar; selecciónala y cópiala manualmente");
    }
  };

  // Resto del componente se mantiene igual...
  if (!macAddress) {
    return (
      <p className="IoT-error-message">Error: MAC Address no encontrado</p>
    );
  }

  const obtenerEstadoTemperatura = (temperatura) => {
    if (temperatura === undefined) return "Desconocida";
    if (temperatura < 20) return "Baja";
    if (temperatura > 30) return "Alta";
    return "Óptima";
  };

  const obtenerEstadoHumedad = (humedad) => {
    if (humedad === undefined) return "Desconocida";
    if (humedad < 30) return "Baja";
    if (humedad > 70) return "Alta";
    return "Óptima";
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "Óptima":
        return "IoT-status-optimal";
      case "Baja":
        return "IoT-status-low";
      case "Alta":
        return "IoT-status-high";
      default:
        return "IoT-status-unknown";
    }
  };

  return (
    <div className="IoT-dashboard-container">
      {/* Contenido JSX existente... */}
      <div className="IoT-dashboard-header">
        <h2 className="IoT-dashboard-title">Dashboard de Dispositivo IoT</h2>

        <div className="IoT-connection-widget">
          <div className="IoT-connection-card">
            <h3 className="IoT-card-header">Estado de Conexión</h3>
            <div className="IoT-connection-body">
              <div className="IoT-connection-status-item">
                <span className="IoT-connection-label">
                  Estado del dispositivo:
                </span>
                <div className="IoT-status-indicator-container">
                  <div
                    className={`IoT-status-indicator ${
                      enLinea ? "IoT-connected" : "IoT-disconnected"
                    }`}
                  ></div>
                  <span className="IoT-connection-text">
                    {enLinea ? "En línea" : "Sin conexión"}
                  </span>
                </div>
              </div>
              <div className="IoT-connection-status-item">
                <span className="IoT-connection-label">MAC Address:</span>
                <span className="IoT-mac-address">{macAddress}</span>
              </div>
              {dispositivo && (
                <div className="IoT-connection-status-item IoT-device-key">
                  <span className="IoT-connection-label">Clave del dispositivo:</span>
                  <span className="IoT-mac-address">
                    {dispositivo.hasKey ? `${dispositivo.keyPrefix}…` : "Sin clave"}
                  </span>
                  <button type="button" className="IoT-button IoT-button-secondary IoT-key-button" onClick={generarClave}>
                    <span className="IoT-button-text">{dispositivo.hasKey ? "Generar otra clave" : "Generar clave"}</span>
                  </button>
                  {claveNueva && (
                    <div className="IoT-key-reveal" role="status">
                      <p>Copia la clave ahora: no se volverá a mostrar. Configúrala en el firmware como cabecera <code>X-Device-Key</code>.</p>
                      <div className="IoT-key-row">
                        <input readOnly value={claveNueva} aria-label="Clave del dispositivo" onFocus={(e) => e.target.select()} />
                        <button type="button" className="IoT-button IoT-button-secondary" onClick={copiarClave}>
                          <span className="IoT-button-text">Copiar</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Botón para ir al historial de acciones */}
      <div className="IoT-history-button-container">
        <Link
          to={`/historialAcciones/${macAddress}`}
          className="IoT-button IoT-button-secondary"
        >
          <div className="IoT-button-icon">
            <div className="IoT-icon-history">
              <div className="IoT-history-arrow"></div>
              <div className="IoT-history-circle"></div>
            </div>
          </div>
          <span className="IoT-button-text">Ver Historial de Acciones</span>
        </Link>
      </div>

      <div className="IoT-dashboard-grid">
        {/* Tarjeta de Temperatura */}
        <div className="IoT-metric-card">
          <div className="IoT-card-content">
            <div className="IoT-card-header">
              <div className="IoT-card-title">
                <div className="IoT-icon-thermometer">
                  <div className="IoT-thermometer-stem"></div>
                  <div className="IoT-thermometer-bulb"></div>
                  <div
                    className="IoT-thermometer-fill"
                    style={{
                      height: `${Math.min(
                        100,
                        Math.max(
                          0,
                          ((datosSensores.temperatura || 0) - 10) / 30
                        ) * 100
                      )}%`,
                    }}
                  ></div>
                </div>
                <h3>Temperatura</h3>
              </div>
            </div>
            <div className="IoT-card-body">
              <div className="IoT-metric-value">
                {datosSensores.temperatura ?? 0}
                <span className="IoT-unit">°C</span>
              </div>
              <div className="IoT-progress-container">
                <div
                  className={`IoT-progress-bar ${getStatusClass(
                    obtenerEstadoTemperatura(datosSensores.temperatura)
                  )}`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, ((datosSensores.temperatura - 10) / 30) * 100)
                    )}%`,
                  }}
                ></div>
              </div>
              <div className="IoT-metric-status">
                <span
                  className={`IoT-status-badge ${getStatusClass(
                    obtenerEstadoTemperatura(datosSensores.temperatura)
                  )}`}
                >
                  {obtenerEstadoTemperatura(datosSensores.temperatura)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tarjeta de Humedad */}
        <div className="IoT-metric-card">
          <div className="IoT-card-content">
            <div className="IoT-card-header">
              <div className="IoT-card-title">
                <div className="IoT-icon-humidity">
                  <div className="IoT-humidity-drop"></div>
                  <div className="IoT-humidity-waves">
                    <div className="IoT-humidity-wave"></div>
                    <div className="IoT-humidity-wave"></div>
                  </div>
                </div>
                <h3>Humedad</h3>
              </div>
            </div>
            <div className="IoT-card-body">
              <div className="IoT-metric-value">
                {datosSensores.humedad ?? 0}
                <span className="IoT-unit">%</span>
              </div>
              <div className="IoT-progress-container">
                <div
                  className={`IoT-progress-bar ${getStatusClass(
                    obtenerEstadoHumedad(datosSensores.humedad)
                  )}`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, datosSensores.humedad)
                    )}%`,
                  }}
                ></div>
              </div>
              <div className="IoT-metric-status">
                <span
                  className={`IoT-status-badge ${getStatusClass(
                    obtenerEstadoHumedad(datosSensores.humedad)
                  )}`}
                >
                  {obtenerEstadoHumedad(datosSensores.humedad)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tarjeta de Humedad del Suelo */}
        <div className="IoT-metric-card">
          <div className="IoT-card-content">
            <div className="IoT-card-header">
              <div className="IoT-card-title">
                <div className="IoT-icon-soil">
                  <div className="IoT-soil-surface"></div>
                  <div className="IoT-soil-plant">
                    <div className="IoT-plant-stem"></div>
                    <div className="IoT-plant-leaf IoT-plant-leaf-left"></div>
                    <div className="IoT-plant-leaf IoT-plant-leaf-right"></div>
                  </div>
                </div>
                <h3>Humedad Suelo</h3>
              </div>
            </div>
            <div className="IoT-card-body">
              <div className="IoT-metric-value">
                {datosSensores.humedadSuelo ?? 0}
                <span className="IoT-unit">%</span>
              </div>
              <div className="IoT-progress-container">
                <div
                  className="IoT-progress-bar"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, datosSensores.humedadSuelo)
                    )}%`,
                  }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Tarjeta de Control de Ventana */}
        <div className="IoT-control-card">
          <div className="IoT-card-content">
            <div className="IoT-card-header">
              <div className="IoT-card-title">
                <div className="IoT-icon-window">
                  <div className="IoT-window-frame">
                    <div className="IoT-window-glass"></div>
                    <div className="IoT-window-handle"></div>
                  </div>
                </div>
                <h3>Control de Ventana</h3>
              </div>
            </div>
            <div className="IoT-card-body">
              <div className="IoT-control-status">
                Estado:{" "}
                <strong>
                  {datosSensores.ventanaAbierta ? "Abierta" : "Cerrada"}
                </strong>
              </div>
              <div className="IoT-control-buttons">
                <button
                  className="IoT-button IoT-button-primary"
                  onClick={() => publicarMensaje("servo", "abrir")}
                  disabled={enviando}
                >
                  <span className="IoT-button-text">Abrir Ventana</span>
                </button>
                <button
                  className="IoT-button IoT-button-danger"
                  onClick={() => publicarMensaje("servo", "cerrar")}
                  disabled={enviando}
                >
                  <span className="IoT-button-text">Cerrar Ventana</span>
                </button>
              </div>
              <div className="IoT-command-info">
                Último comando:{" "}
                <span className="IoT-command-value">
                  {lastCommands.servo || "Ninguno"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tarjeta de Control de Ventilador */}
        <div className="IoT-control-card">
          <div className="IoT-card-content">
            <div className="IoT-card-header">
              <div className="IoT-card-title">
                <div className="IoT-icon-fan">
                  <div className="IoT-fan-center"></div>
                  <div className="IoT-fan-blades">
                    <div className="IoT-fan-blade IoT-fan-blade-1"></div>
                    <div className="IoT-fan-blade IoT-fan-blade-2"></div>
                    <div className="IoT-fan-blade IoT-fan-blade-3"></div>
                  </div>
                </div>
                <h3>Control de Ventilador</h3>
              </div>
            </div>
            <div className="IoT-card-body">
              <div className="IoT-control-status">
                Estado:{" "}
                <strong>
                  {datosSensores.ventiladorActivo ? "Encendido" : "Apagado"}
                </strong>
              </div>
              <div className="IoT-control-buttons">
                <button
                  className="IoT-button IoT-button-primary"
                  onClick={() => publicarMensaje("ventilador", "encender")}
                  disabled={enviando}
                >
                  <span className="IoT-button-text">Encender Ventiladores</span>
                </button>
                <button
                  className="IoT-button IoT-button-danger"
                  onClick={() => publicarMensaje("ventilador", "apagar")}
                  disabled={enviando}
                >
                  <span className="IoT-button-text">Apagar Ventiladores</span>
                </button>
              </div>
              <div className="IoT-speed-control">
                <label className="IoT-speed-label" htmlFor="IoT-velocidad">
                  Velocidad: {velocidad ?? datosSensores.ventiladorVelocidad ?? 0}
                </label>
                <div className="IoT-slider-container">
                  {/* El comando se envía al soltar el control, no en cada movimiento */}
                  <input
                    id="IoT-velocidad"
                    type="range"
                    min="0"
                    max="255"
                    value={velocidad ?? datosSensores.ventiladorVelocidad ?? 0}
                    onChange={(e) => setVelocidad(Number(e.target.value))}
                    onPointerUp={(e) => publicarMensaje("velocidad", e.currentTarget.value).then(() => setVelocidad(null))}
                    onKeyUp={(e) => publicarMensaje("velocidad", e.currentTarget.value).then(() => setVelocidad(null))}
                    disabled={enviando}
                    className="IoT-slider"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tarjeta de Sistema de Riego */}
        <div className="IoT-control-card">
          <div className="IoT-card-content">
            <div className="IoT-card-header">
              <div className="IoT-card-title">
                <div className="IoT-icon-irrigation">
                  <div className="IoT-irrigation-sprinkler">
                    <div className="IoT-sprinkler-head"></div>
                    <div className="IoT-sprinkler-base"></div>
                    <div className="IoT-water-drops">
                      <div className="IoT-water-drop IoT-water-drop-1"></div>
                      <div className="IoT-water-drop IoT-water-drop-2"></div>
                      <div className="IoT-water-drop IoT-water-drop-3"></div>
                    </div>
                  </div>
                </div>
                <h3>Sistema de Riego</h3>
              </div>
            </div>
            <div className="IoT-card-body">
              <div className="IoT-control-status">
                Estado:{" "}
                <strong>
                  {datosSensores.riegoActivo ? "Activo" : "Inactivo"}
                </strong>
              </div>
              <div className="IoT-control-buttons">
                <button
                  className="IoT-button IoT-button-primary"
                  onClick={() => publicarMensaje("riego", "activar")}
                  disabled={enviando}
                >
                  <span className="IoT-button-text">Activar Riego</span>
                </button>
                <button
                  className="IoT-button IoT-button-danger"
                  onClick={() => publicarMensaje("riego", "desactivar")}
                  disabled={enviando}
                >
                  <span className="IoT-button-text">Desactivar Riego</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
