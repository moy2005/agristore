import { FaBox, FaBuilding, FaChartBar, FaChevronDown, FaChevronUp, FaEnvelope, FaLeaf, FaMicrochip, FaReceipt, FaSearch, FaShoppingCart, FaSignInAlt, FaSignOutAlt, FaUser, FaUserCog, FaUserPlus, FaUserShield, FaUsers } from 'react-icons/fa';
import { useState, useEffect, useMemo, useRef } from "react";
import { useCart } from "../context/CartContext";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getProductsRequest } from "../api/products";
import { precargarTurnstile } from "../lib/turnstile";
import "../styles/navbar.css";
import { useCategories } from "../context/CategoryContext";

// Al acercarse a "Iniciar sesión" o "Registrarse" se adelanta lo que esa página necesita
const alAcercarse = (cargarPagina) => {
  const precargar = () => {
    precargarTurnstile();
    cargarPagina().catch(() => {});
  };
  return { onPointerEnter: precargar, onFocus: precargar };
};
const PRECARGA_LOGIN = alAcercarse(() => import("../pages/autenticacion/LoginPage"));
const PRECARGA_REGISTRO = alAcercarse(() => import("../pages/autenticacion/RegisterPage"));

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { unidades } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAdminMenuOpen, setIsAdminMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [catalogo, setCatalogo] = useState(null); // null: todavía no se ha pedido
  const catalogoPedido = useRef(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef(null);
  const adminMenuRef = useRef(null);
  const { categories, getCategories } = useCategories();
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const categoryMenuRef = useRef(null);

  // Check if user has specific role
  const hasRole = (role) => user && user.role === role;

  const toggleCategoryMenu = () => {
    setIsCategoryMenuOpen(!isCategoryMenuOpen);
    if (isProfileOpen) setIsProfileOpen(false);
    if (isAdminMenuOpen) setIsAdminMenuOpen(false);
  };

  const handleCategorySelect = (categoryId) => {
    navigate(categoryId ? `/catalog?category=${categoryId}` : '/catalog');
    setIsCategoryMenuOpen(false);
    setIsMenuOpen(false);
  };


  const handleLogout = () => {
    logout();
    navigate('/login');
    setIsMenuOpen(false);
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const toggleProfile = () => {
    setIsProfileOpen(!isProfileOpen);
    if (isAdminMenuOpen) setIsAdminMenuOpen(false);
  };

  const toggleAdminMenu = () => {
    setIsAdminMenuOpen(!isAdminMenuOpen);
    if (isProfileOpen) setIsProfileOpen(false);
  };

  useEffect(() => {
    // Carga de apoyo: si falla, la lista queda vacía y la página sigue funcionando
    getCategories().catch(() => {});
  }, [getCategories]);

  // Las sugerencias necesitan el catálogo: se pide la primera vez que se usa el buscador
  const cargarCatalogo = async () => {
    if (catalogoPedido.current) return;
    catalogoPedido.current = true;
    try {
      const { data } = await getProductsRequest();
      setCatalogo(data);
    } catch {
      catalogoPedido.current = false; // se reintenta al volver a escribir
    }
  };

  const filteredProducts = useMemo(() => {
    const termino = searchTerm.trim().toLowerCase();
    if (!termino || !catalogo) return [];
    return catalogo.filter((product) => product.name.toLowerCase().includes(termino)).slice(0, 8);
  }, [searchTerm, catalogo]);

  const alEscribir = (e) => {
    setSearchTerm(e.target.value);
    setShowResults(e.target.value.trim() !== "");
    cargarCatalogo();
  };
  const alEnfocarBuscador = () => {
    cargarCatalogo();
    if (searchTerm.trim() !== "") setShowResults(true);
  };

  // Enter o el botón de la lupa: búsqueda completa en el catálogo
  const buscar = () => {
    const termino = searchTerm.trim();
    setShowResults(false);
    setIsMenuOpen(false);
    navigate(termino ? `/catalog?q=${encodeURIComponent(termino)}` : '/catalog');
  };
  const alPresionarTecla = (e) => {
    if (e.key === 'Enter') buscar();
    if (e.key === 'Escape') setShowResults(false);
  };

  // Handle product selection
  const handleProductSelect = (productId) => {
    setSearchTerm("");
    setShowResults(false);
    setIsMenuOpen(false);
    navigate(`/products/${productId}`);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isMenuOpen && !event.target.closest('.nav-menu') && !event.target.closest('.hamburger')) {
        setIsMenuOpen(false);
      }

      if (isProfileOpen && !event.target.closest('.profile-dropdown')) {
        setIsProfileOpen(false);
      }

      if (isAdminMenuOpen && adminMenuRef.current && !adminMenuRef.current.contains(event.target)) {
        setIsAdminMenuOpen(false);
      }

      if (isCategoryMenuOpen && categoryMenuRef.current && !categoryMenuRef.current.contains(event.target)) {
        setIsCategoryMenuOpen(false);
      }

      if (showResults && searchRef.current && !searchRef.current.contains(event.target)) {
        setShowResults(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [isMenuOpen, isProfileOpen, isAdminMenuOpen, isCategoryMenuOpen, showResults]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
      if (window.innerWidth > 768) {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <header className="header txt">
      <div className="header-top">
        <div className="container">
          <div className="logo">
            <Link to="/">
              <FaLeaf aria-hidden="true" />
              <span className="h1-form">AgriStore</span>
            </Link>
          </div>

          {!isMobile && (
            <div className="search-bar" ref={searchRef}>
              <input
                className="txt"
                type="text"
                placeholder="Buscar productos..."
                value={searchTerm}
                onChange={alEscribir}
                onFocus={alEnfocarBuscador}
                onKeyDown={alPresionarTecla}
                aria-label="Buscar productos"
              />
              <button type="button" onClick={buscar} aria-label="Buscar">
                <FaSearch aria-hidden="true" />
              </button>

              {/* Search results dropdown */}
              {showResults && filteredProducts.length > 0 && (
                <div className="search-results-dropdown">
                  <ul>
                    {filteredProducts.map(product => (
                      <li key={product._id} onClick={() => handleProductSelect(product._id)}>
                        <div className="search-result-item">
                          <div className="search-result-image">
                            <img
                              src={product.images && product.images.length > 0 ? product.images[0] : '/placeholder-image.jpg'}
                              alt={product.name}
                            />
                          </div>
                          <div className="search-result-name">{product.name}</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {showResults && catalogo && filteredProducts.length === 0 && (
                <div className="search-results-dropdown">
                  <div className="no-results">No se encontraron productos</div>
                </div>
              )}
            </div>
          )}

          <div className="user-actions">
            {!hasRole("admin") && (
              <Link to="/cart" className="nav-carrito" aria-label={`Carrito, ${unidades} ${unidades === 1 ? 'artículo' : 'artículos'}`}>
                <FaShoppingCart aria-hidden="true" />
                {unidades > 0 && <span className="nav-carrito__contador">{unidades > 99 ? '99+' : unidades}</span>}
              </Link>
            )}
            {isMobile && (
              <button className="hamburger" onClick={toggleMenu} aria-label="Menu">
                <span></span>
                <span></span>
                <span></span>
              </button>
            )}

            {!isMobile && !user && (
              <div className="auth-buttons">
                <Link to="/login" className="btn-login" {...PRECARGA_LOGIN}>
                  <FaSignOutAlt aria-hidden="true" /> Iniciar Sesión
                </Link>
                <Link to="/register" className="btn-register" {...PRECARGA_REGISTRO}>
                  Registrarse
                </Link>
              </div>
            )}

            {!isMobile && user && (
              <div className="user-menu">
                {hasRole("cliente") && (
                  <div className="profile-dropdown">
                    <button
                      className="dropdown-button"
                      onClick={toggleProfile}
                      aria-expanded={isProfileOpen}
                    >
                      <FaUser aria-hidden="true" />
                      <span>Mi Perfil</span>
                      {isProfileOpen ? <FaChevronUp aria-hidden="true" /> : <FaChevronDown aria-hidden="true" />}
                    </button>
                    <div className={`dropdown-content ${isProfileOpen ? 'show' : ''}`}>
                      <Link to="/cuenta">Ver Perfil</Link>
                      <Link to="/cuenta/pedidos">Mis pedidos</Link>
                      <Link to="/cuenta/dispositivos">Dispositivo IoT</Link>
                      <button onClick={handleLogout} className="logout-btn">
                        <FaSignOutAlt className="txt" aria-hidden="true" /> Cerrar Sesión
                      </button>
                    </div>
                  </div>
                )}

                {hasRole("admin") && (
                  <div className="admin-dropdown" ref={adminMenuRef}>
                    <button
                      className="admin-dropdown-button"
                      onClick={toggleAdminMenu}
                      aria-expanded={isAdminMenuOpen}
                    >
                      <FaUserShield aria-hidden="true" />
                      <span>Panel Admin</span>
                      {isAdminMenuOpen ? <FaChevronUp aria-hidden="true" /> : <FaChevronDown aria-hidden="true" />}
                    </button>
                    <div className={`admin-dropdown-content ${isAdminMenuOpen ? 'show' : ''}`}>
                      <Link to="/admin">
                        <FaUserCog aria-hidden="true" /> Perfil Admin
                      </Link>
                      <Link to="/admin/usuarios">
                        <FaUsers aria-hidden="true" /> Gestionar Usuarios
                      </Link>
                      <Link to="/admin/productos">
                        <FaBox aria-hidden="true" /> Gestionar Productos
                      </Link>
                      <Link to="/admin/pedidos">
                        <FaReceipt aria-hidden="true" /> Pedidos
                      </Link>
                      <Link to="/admin/reportes">
                        <FaChartBar aria-hidden="true" /> Reportes
                      </Link>
                      <Link to="/admin/mensajes">
                        <FaEnvelope aria-hidden="true" /> Mensajes
                      </Link>
                      <Link to="/admin/empresa">
                        <FaBuilding aria-hidden="true" /> Empresa
                      </Link>
                      <button onClick={handleLogout} className="logout-btn">
                        <FaSignOutAlt className="txt" aria-hidden="true" /> Cerrar Sesión
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile search bar */}
      {isMobile && (
        <div className="mobile-search-container">
          <div className="search-bar mobile-search" ref={searchRef}>
            <input
              type="text"
              placeholder="Buscar productos..."
              value={searchTerm}
              onChange={alEscribir}
              onFocus={alEnfocarBuscador}
              onKeyDown={alPresionarTecla}
              aria-label="Buscar productos"
            />
            <button type="button" onClick={buscar} aria-label="Buscar">
              <FaSearch aria-hidden="true" />
            </button>

            {/* Mobile search results dropdown */}
            {showResults && filteredProducts.length > 0 && (
              <div className="search-results-dropdown mobile">
                <ul>
                  {filteredProducts.map(product => (
                    <li key={product._id} onClick={() => handleProductSelect(product._id)}>
                      <div className="search-result-item">
                        <div className="search-result-image">
                          <img
                            src={product.images && product.images.length > 0 ? product.images[0] : '/placeholder-image.jpg'}
                            alt={product.name}
                          />
                        </div>
                        <div className="search-result-name">{product.name}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {showResults && catalogo && filteredProducts.length === 0 && (
              <div className="search-results-dropdown mobile">
                <div className="no-results">No se encontraron productos</div>
              </div>
            )}
          </div>
        </div>
      )}

      <nav className={`header-nav ${isMobile ? 'mobile' : ''}`}>
        <div className="container nav-container">
          <ul className={`nav-menu ${isMenuOpen && isMobile ? 'active' : ''}`}>
            {/* Public navigation links */}
            <li><Link to="/" onClick={() => setIsMenuOpen(false)}>Inicio</Link></li>
            <li><Link to="/catalog" onClick={() => setIsMenuOpen(false)}>Productos</Link></li>
            <li className="vet-nav-item">
                <div className="vet-category-dropdown" ref={categoryMenuRef}>
                  <button
                    className="vet-nav-link vet-category-button txt"
                    onClick={toggleCategoryMenu}
                    aria-expanded={isCategoryMenuOpen}
                  >
                    Categorias <FaChevronDown aria-hidden="true" className={`vet-chevron ${isCategoryMenuOpen ? 'vet-rotate' : ''}`} />
                  </button>
                  <div className={`vet-category-content ${isCategoryMenuOpen ? 'vet-show' : ''}`}>
                    <div
                      className="vet-category-link"
                      onClick={() => handleCategorySelect(null)}
                    >
                      Todas las categorías
                    </div>
                    {categories.map(category => (
                      <div
                        key={category._id}
                        className="vet-category-link"
                        onClick={() => handleCategorySelect(category._id)}
                      >
                        {category.name}
                      </div>
                    ))}
                  </div>
                </div>
              </li>
            <li><Link to="/nosotros" onClick={() => setIsMenuOpen(false)}>Empresa</Link></li>
            <li><Link to="/politicas" onClick={() => setIsMenuOpen(false)}>Politicas</Link></li>


            {/* Only show admin links in the mobile menu (desktop uses dropdown in header) */}
            {isMobile && hasRole("admin") && (
              <li className="mobile-admin-section">
                <div className="admin-section-title">
                  <FaUserShield aria-hidden="true" /> Administración
                </div>
                <ul className="mobile-admin-links">
                  <li>
                    <Link to="/admin" onClick={() => setIsMenuOpen(false)}>
                      <FaUserCog aria-hidden="true" /> Perfil Admin
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin/usuarios" onClick={() => setIsMenuOpen(false)}>
                      <FaUsers aria-hidden="true" /> Gestionar Usuarios
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin/productos" onClick={() => setIsMenuOpen(false)}>
                      <FaBox aria-hidden="true" /> Gestionar Productos
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin/pedidos" onClick={() => setIsMenuOpen(false)}>
                      <FaReceipt aria-hidden="true" /> Pedidos
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin/reportes" onClick={() => setIsMenuOpen(false)}>
                      <FaChartBar aria-hidden="true" /> Reportes
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin/mensajes" onClick={() => setIsMenuOpen(false)}>
                      <FaEnvelope aria-hidden="true" /> Mensajes
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin/empresa" onClick={() => setIsMenuOpen(false)}>
                      <FaBuilding aria-hidden="true" /> Empresa
                    </Link>
                  </li>
                </ul>
              </li>
            )}

            {/* Mobile-only menu items for user actions */}
            {isMobile && !user && (
              <div className="mobile-auth">
                <li className="mobile-auth-item">
                  <Link to="/login" className="mobile-login" onClick={() => setIsMenuOpen(false)}>
                    <FaSignInAlt aria-hidden="true" /> Iniciar Sesión
                  </Link>
                </li>
                <li className="mobile-auth-item">
                  <Link to="/register" className="mobile-register" onClick={() => setIsMenuOpen(false)}>
                    <FaUserPlus aria-hidden="true" /> Registrarse
                  </Link>
                </li>
              </div>
            )}

            {isMobile && user && hasRole("cliente") && (
              <div className="mobile-user-menu">
                <li>
                  <Link to="/cuenta" onClick={() => setIsMenuOpen(false)}>
                    <FaUser aria-hidden="true" /> Ver Perfil
                  </Link>
                </li>
                <li>
                  <Link to="/cuenta/pedidos" onClick={() => setIsMenuOpen(false)}>
                    <FaReceipt aria-hidden="true" /> Mis pedidos
                  </Link>
                </li>
                <li>
                  <Link to="/cuenta/dispositivos" onClick={() => setIsMenuOpen(false)}>
                    <FaMicrochip aria-hidden="true" /> Dispositivo IoT
                  </Link>
                </li>
                <li>
                  <button onClick={handleLogout} className="mobile-logout">
                    <FaSignOutAlt aria-hidden="true" /> Cerrar Sesión
                  </button>
                </li>
              </div>
            )}

            {isMobile && user && hasRole("admin") && (
              <div className="mobile-user-menu">
                <li>
                  <button onClick={handleLogout} className="mobile-logout">
                    <FaSignOutAlt aria-hidden="true" /> Cerrar Sesión
                  </button>
                </li>
              </div>
            )}
          </ul>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;

