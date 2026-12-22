import { Link } from 'react-router-dom';
import '../../styles/empresa.css';

function EmpresaPage() {
  const cardData = [
    {
      id: 'misiones',
      title: 'Misiones',
      icon: '🎯',
      description: 'Administra las misiones: agrega, edita, elimina y cambia su estado de visibilidad.',
      color: '#FF8C00', // Dark orange
      path: '/admin/empresa/mision'
    },
    {
      id: 'visiones',
      title: 'Visiones',
      icon: '👁️',
      description: 'Gestiona las visiones: crea, actualiza, elimina y controla su visibilidad.',
      color: '#FFD700', // Golden yellow
      path: '/admin/empresa/vision'
    },
    {
      id: 'politicas',
      title: 'Políticas',
      icon: '📋',
      description: 'Maneja las políticas: agrega, edita, borra y ajusta su estado de publicación.',
      color: '#FFA500', // Orange
      path: '/admin/empresa/politicas'
    },
    {
      id: 'preguntasFre',
      title: 'Preguntas Frecuentes',
      icon: '❓',
      description: 'Administra las preguntas frecuentes: añade, modifica, elimina y oculta si es necesario.',
      color: '#FF6347', // Tomato (orange-red)
      path: '/admin/empresa/preguntas'
    },
    {
      id: 'redesSociales',
      title: 'Redes Sociales',
      icon: '📱',
      description: 'Gestiona los enlaces y perfiles de redes sociales de la empresa.',
      color: '#4682B4', // Steel blue
      path: '/admin/empresa/redes-sociales'
    },
    {
      id: 'ubicacion',
      title: 'Ubicación',
      icon: '📍',
      description: 'Administra la dirección, mapas y datos de contacto físico de la empresa.',
      color: '#32CD32', // Lime green
      path: '/admin/empresa/ubicacion'
    }
  ];

  return (
    <section className="vetcare-empresa-container">
      <div className="vetcare-page-header">
        <h1 className="vetcare-title">Contenido de la empresa</h1>
      </div>

      <div className="vetcare-cards-container">
        {cardData.map((card) => (
          <Link
            key={card.id}
            to={card.path}
            className={`vetcare-card vetcare-card-${card.id}`}
            style={{ '--color-tarjeta': card.color }}
          >
            <div className="vetcare-card-content">
              <div className="vetcare-card-icon" style={{ backgroundColor: card.color }} aria-hidden="true">
                {card.icon}
              </div>
              <h2 className="vetcare-card-title">{card.title}</h2>
              <p className="vetcare-card-description">{card.description}</p>
              <span className="vetcare-card-indicator" style={{ backgroundColor: card.color }} />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default EmpresaPage;

