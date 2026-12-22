import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaDesktop, FaLightbulb, FaMobileAlt, FaPlus } from 'react-icons/fa';
import ModalAddDevice from '../../components/ModalAddDevice';
import { useDispositivos } from '../../hooks/useDispositivos';
import '../../styles/inicio.css';

const ICONOS = { Ordenador: FaDesktop, Móvil: FaMobileAlt, Luz: FaLightbulb };

// Dispositivos IoT del cliente: abre el panel de cada uno o agrega uno nuevo
const Inicio = () => {
    const { dispositivos, loading, error, asignarDispositivo } = useDispositivos();
    const [modal, setModal] = useState(false);
    const navigate = useNavigate();

    if (loading && dispositivos.length === 0) {
        return (
            <div className="loading-container" role="status" aria-label="Cargando dispositivos">
                <div className="wrapper">
                    <div className="circle"></div>
                    <div className="circle"></div>
                    <div className="circle"></div>
                    <div className="shadow"></div>
                    <div className="shadow"></div>
                    <div className="shadow"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="inicio-container">
            <h1 className="tienda-oculto">Mis dispositivos</h1>
            {error && <p className="tienda-error" role="alert">{error}</p>}
            <div className="grid-container">
                {dispositivos.map((dispositivo) => {
                    const Icono = ICONOS[dispositivo.tipo] ?? FaDesktop;
                    return (
                        <button
                            type="button"
                            key={dispositivo._id}
                            className="device-card"
                            onClick={() => navigate(`/cuenta/dispositivos/${dispositivo.macAddress}`)}
                        >
                            <Icono className="icon" aria-hidden="true" />
                            <h2 className="device-title">{dispositivo.name}</h2>
                            <p className="device-type">{dispositivo.tipo || 'Dispositivo'}</p>
                        </button>
                    );
                })}
                <button type="button" className="add-card" onClick={() => setModal(true)}>
                    <FaPlus className="icon" aria-hidden="true" />
                    <span className="device-title">Agregar</span>
                </button>
            </div>
            {modal && <ModalAddDevice onClose={() => setModal(false)} onSubmit={asignarDispositivo} />}
        </div>
    );
};

export default Inicio;
