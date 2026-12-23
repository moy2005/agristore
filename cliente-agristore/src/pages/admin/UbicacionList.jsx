import { FaEdit, FaTrash } from 'react-icons/fa';
import { useEffect, useState } from "react";
import { useUbicaciones } from "../../context/UbicacionContext";
import { toast } from "../../lib/avisos";
import { mensajeDeError } from "../../lib/formato";
import "../../styles/misionesList.css";

const VACIA = { nombre: "AgriStore", direccion: "", ciudad: "", horario: "", telefono: "", coordenadas: "" };

// Google Maps copia las coordenadas como "19.0436, -98.1981"
const leerCoordenadas = (texto) => {
  const partes = texto.split(",").map((n) => Number(n.trim() || NaN));
  if (partes.length !== 2 || partes.some(Number.isNaN)) return null;
  return { latitud: partes[0], longitud: partes[1] };
};

export default function UbicacionList() {
  const { ubicaciones, getUbicaciones, deleteUbicacion, createUbicacion, updateUbicacion } = useUbicaciones();
  const [isOpen, setIsOpen] = useState(false);
  const [ubicacionEdit, setUbicacionEdit] = useState(VACIA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchUbicaciones = async () => {
      try {
        setLoading(true);
        await getUbicaciones();
        setError(null);
      } catch (err) {
        setError("Error al cargar las ubicaciones");
      } finally {
        setLoading(false);
      }
    };

    fetchUbicaciones();
  }, [getUbicaciones]);

  const handleDelete = async (id) => {
    try {
      await deleteUbicacion(id);
      toast.success("Ubicación eliminada correctamente", {
        className: "vet-mission-toast-notification",
      });
    } catch (err) {
      toast.error(mensajeDeError(err, "Error al eliminar la ubicación"));
    }
  };

  const handleEdit = (ubicacion) => {
    setUbicacionEdit({
      _id: ubicacion._id,
      nombre: ubicacion.nombre ?? "",
      direccion: ubicacion.direccion ?? "",
      ciudad: ubicacion.ciudad ?? "",
      horario: ubicacion.horario ?? "",
      telefono: ubicacion.telefono ?? "",
      coordenadas: `${ubicacion.latitud}, ${ubicacion.longitud}`,
    });
    openModal();
  };

  const handleCreate = () => {
    setUbicacionEdit(VACIA);
    openModal();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const { _id, coordenadas, ...datos } = ubicacionEdit;
    const punto = leerCoordenadas(coordenadas);
    if (!punto) {
      toast.error("Escribe las coordenadas como 19.0436, -98.1981");
      return;
    }

    try {
      if (_id) await updateUbicacion(_id, { ...datos, ...punto });
      else await createUbicacion({ ...datos, ...punto });
      toast.success(_id ? "Ubicación actualizada" : "Ubicación creada");
      closeModal();
    } catch (err) {
      toast.error(mensajeDeError(err, "Error al guardar la ubicación"));
    }
  };

  const closeModal = () => {
    const modalOverlay = document.getElementById("vet-mission-modal-overlay");
    if (modalOverlay) {
      modalOverlay.classList.remove("vet-mission-active");

      setTimeout(() => {
        setIsOpen(false);
      }, 300);
    } else {
      setIsOpen(false);
    }
  };

  const openModal = () => {
    setIsOpen(true);
    setTimeout(() => {
      const modalOverlay = document.getElementById("vet-mission-modal-overlay");
      if (modalOverlay) {
        modalOverlay.classList.add("vet-mission-active");
      }
    }, 50);
  };

  const handleRetry = () => {
    setError(null);
    setLoading(true);
    getUbicaciones().finally(() => setLoading(false));
  };

  if (loading) {
    return (
      <div className="vet-mission-container">
        <div className="vet-mission-loading-container">
          <div className="vet-mission-loading-spinner"></div>
          <p>Cargando ubicaciones...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="vet-mission-container">
        <div className="vet-mission-error-container">
          <h2>Ocurrió un error</h2>
          <p>{error}</p>
          <button onClick={handleRetry} className="vet-mission-retry-btn">
            Intentar nuevamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="vet-mission-container">

      <div className="vet-mission-header">
        <h1 className="vet-mission-title">Lista de Ubicaciones</h1>
        <button onClick={handleCreate} className="vet-mission-create-btn">
          Crear Nueva Ubicación
        </button>
      </div>

      {ubicaciones.length === 0 ? (
        <div className="vet-mission-empty-state">
          <p className="vet-mission-text">No hay ubicaciones disponibles</p>
          <button onClick={handleCreate} className="vet-mission-create-btn">
            Crear tu primera ubicación
          </button>
        </div>
      ) : (
        <div className="vet-mission-table-responsive">
          <table className="vet-mission-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Dirección</th>
                <th>Ciudad</th>
                <th>Horario</th>
                <th>Teléfono</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ubicaciones.map((ubicacion) => (
                <tr key={ubicacion._id}>
                  <td data-label="Nombre">{ubicacion.nombre}</td>
                  <td data-label="Dirección">{ubicacion.direccion}</td>
                  <td data-label="Ciudad">{ubicacion.ciudad}</td>
                  <td data-label="Horario">{ubicacion.horario}</td>
                  <td data-label="Teléfono">{ubicacion.telefono}</td>
                  <td data-label="Acciones">
                    <div className="vet-mission-actions">
                      <button
                        onClick={() => handleEdit(ubicacion)}
                        className="vet-mission-edit-btn"
                        aria-label="Editar ubicación"
                      >
                        <FaEdit aria-hidden="true" />
                      </button>
                      <button
                        onClick={() => handleDelete(ubicacion._id)}
                        className="vet-mission-delete-btn"
                        aria-label="Eliminar ubicación"
                      >
                        <FaTrash aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isOpen && (
        <div id="vet-mission-modal-overlay" className="vet-mission-modal-overlay">
          <div className="vet-mission-modal-container">
            <div className="vet-mission-modal-header">
              <h2 className="vet-mission-modal-title">
                {ubicacionEdit._id ? "Editar Ubicación" : "Crear Ubicación"}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="vet-mission-modal-body">
                <div className="vet-mission-form-group">
                  <label htmlFor="nombre" className="vet-mission-form-label">Nombre:</label>
                  <input
                    id="nombre"
                    type="text"
                    className="vet-mission-form-control"
                    value={ubicacionEdit.nombre}
                    onChange={(e) => setUbicacionEdit({ ...ubicacionEdit, nombre: e.target.value })}
                    required
                  />
                </div>
                <div className="vet-mission-form-group">
                  <label htmlFor="direccion" className="vet-mission-form-label">Dirección:</label>
                  <input
                    id="direccion"
                    type="text"
                    className="vet-mission-form-control"
                    value={ubicacionEdit.direccion}
                    onChange={(e) => setUbicacionEdit({ ...ubicacionEdit, direccion: e.target.value })}
                    placeholder="Calle y número, colonia"
                    required
                  />
                </div>
                <div className="vet-mission-form-group">
                  <label htmlFor="ciudad" className="vet-mission-form-label">Ciudad, estado y código postal:</label>
                  <input
                    id="ciudad"
                    type="text"
                    className="vet-mission-form-control"
                    value={ubicacionEdit.ciudad}
                    onChange={(e) => setUbicacionEdit({ ...ubicacionEdit, ciudad: e.target.value })}
                    required
                  />
                </div>
                <div className="vet-mission-form-group">
                  <label htmlFor="horario" className="vet-mission-form-label">Horario:</label>
                  <input
                    id="horario"
                    type="text"
                    className="vet-mission-form-control"
                    value={ubicacionEdit.horario}
                    onChange={(e) => setUbicacionEdit({ ...ubicacionEdit, horario: e.target.value })}
                    placeholder="Lunes a viernes, 9:00 a 18:00"
                  />
                </div>
                <div className="vet-mission-form-group">
                  <label htmlFor="telefono" className="vet-mission-form-label">Teléfono:</label>
                  <input
                    id="telefono"
                    type="tel"
                    className="vet-mission-form-control"
                    value={ubicacionEdit.telefono}
                    onChange={(e) => setUbicacionEdit({ ...ubicacionEdit, telefono: e.target.value })}
                  />
                </div>
                <div className="vet-mission-form-group">
                  <label htmlFor="coordenadas" className="vet-mission-form-label">Coordenadas:</label>
                  <input
                    id="coordenadas"
                    type="text"
                    className="vet-mission-form-control"
                    value={ubicacionEdit.coordenadas}
                    onChange={(e) => setUbicacionEdit({ ...ubicacionEdit, coordenadas: e.target.value })}
                    placeholder="19.0436, -98.1981"
                    aria-describedby="ayuda-coordenadas"
                    required
                  />
                  <small id="ayuda-coordenadas">
                    En Google Maps, haz clic derecho sobre tu tienda y elige los números que aparecen arriba: se copian solos. Pégalos aquí.
                  </small>
                </div>
              </div>
              <div className="vet-mission-modal-footer">
                <button type="button" onClick={closeModal} className="vet-mission-btn vet-mission-btn-cancel">
                  Cancelar
                </button>
                <button type="submit" className="vet-mission-btn vet-mission-btn-success">
                  {ubicacionEdit._id ? "Actualizar" : "Crear"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}