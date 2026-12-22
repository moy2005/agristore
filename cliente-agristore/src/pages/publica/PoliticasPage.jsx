import { FaCalendarAlt, FaCalendarCheck, FaCalendarPlus, FaChevronDown, FaChevronUp, FaFileAlt, FaFileSignature } from 'react-icons/fa';
import React, { useState, useEffect } from 'react';
import { usePoliticas } from '../../context/politicaContext';
import { formatoFecha } from '../../lib/formato';
import '../../styles/politicas.css'

function PoliticasPage() {
  const { politicas, getPoliticas } = usePoliticas();
  const [activeIndex, setActiveIndex] = useState(null);
  const [hoveredCard, setHoveredCard] = useState(null);

  useEffect(() => {
    // Carga de apoyo: si falla, la lista queda vacía y la página sigue funcionando
    getPoliticas().catch(() => {});
  }, [getPoliticas]);

  const toggleAccordion = (index) => {
    setActiveIndex(activeIndex === index ? null : index);
  };

  // Filtrar solo políticas activas (estado: true)
  const politicasActivas = politicas.filter(politica => politica.estado);

  return (
    <div className="vetcare-politicas-container">
      <div className="vetcare-politicas-header">
        <div className="vetcare-header-content">
          <h1 className="vetcare-main-title">
            <span className="vetcare-title-highlight">Políticas</span>
          </h1>
          <p className="vetcare-header-description">
            Conoce las normativas y directrices que guían nuestro trabajo diario y garantizan la excelencia en nuestro servicio
          </p>
          <div className="vetcare-header-decoration">
            <div className="vetcare-decoration-leaf vetcare-leaf-1"></div>
            <div className="vetcare-decoration-leaf vetcare-leaf-2"></div>
            <div className="vetcare-decoration-paw"></div>
          </div>
        </div>
      </div>

      {politicasActivas.length === 0 ? (
        <div className="vetcare-empty-state">
          <div className="vetcare-empty-icon-container">
            <FaFileAlt className="vetcare-empty-icon" aria-hidden="true" />
            <div className="vetcare-empty-icon-shadow"></div>
          </div>
          <h3 className="vetcare-empty-title">No hay políticas activas</h3>
          <p className="vetcare-empty-message">Actualmente no hay políticas disponibles para mostrar</p>
        </div>
      ) : (
        <div className="vetcare-politicas-grid">
          {politicasActivas.map((politica, index) => (
            <div 
              key={politica._id} 
              className={`vetcare-politica-card ${activeIndex === index ? 'active' : ''} ${hoveredCard === index ? 'hovered' : ''}`}
              onClick={() => toggleAccordion(index)}
              onMouseEnter={() => setHoveredCard(index)}
              onMouseLeave={() => setHoveredCard(null)}
            >
              <div className="vetcare-card-glow"></div>
              <div className="vetcare-card-border"></div>
              <div className="vetcare-card-content">
                <div className="vetcare-card-header">
                  <div className="vetcare-card-icon">
                    <FaFileSignature aria-hidden="true" />
                    <div className="vetcare-icon-circle"></div>
                  </div>
                  <h3 className="vetcare-card-title">{politica.title}</h3>
                </div>
                
                <p className="vetcare-card-description">
                  {politica.description.length > 100 
                    ? `${politica.description.substring(0, 100)}...` 
                    : politica.description}
                </p>
                
                <div className="vetcare-card-footer">
                  <div className="vetcare-date-info">
                    <FaCalendarAlt aria-hidden="true" />
                    <span>{formatoFecha(politica.createdAt)}</span>
                  </div>
                  
                  <div className="vetcare-accordion-indicator">
                    {activeIndex === index ? <FaChevronUp aria-hidden="true" /> : <FaChevronDown aria-hidden="true" />}
                  </div>
                </div>
                
                <div className={`vetcare-accordion-content ${activeIndex === index ? 'expanded' : ''}`}>
                  <div className="vetcare-policy-details">
                    <h4>Detalles de la política</h4>
                    <p className="vetcare-policy-fulltext">{politica.description}</p>
                    
                    <div className="vetcare-policy-meta">
                      <div className="vetcare-meta-item">
                        <FaCalendarPlus aria-hidden="true" />
                        <span>
                          <strong>Creada:</strong> {formatoFecha(politica.createdAt)}
                        </span>
                      </div>
                      {politica.updatedAt && (
                        <div className="vetcare-meta-item">
                          <FaCalendarCheck aria-hidden="true" />
                          <span>
                            <strong>Actualizada:</strong> {formatoFecha(politica.updatedAt)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PoliticasPage;