import { useEffect } from "react";
import { useUbicaciones } from "../../context/UbicacionContext";
import { useRedesSociales } from "../../context/RedesSociales";
import { FaBehance, FaDiscord, FaFacebookF, FaFlickr, FaGithub, FaGlobe, FaInstagram, FaLinkedinIn, FaMapMarkerAlt, FaMediumM, FaPinterestP, FaRedditAlien, FaSnapchatGhost, FaSpotify, FaTelegramPlane, FaTiktok, FaTumblr, FaTwitch, FaTwitter, FaVimeoV, FaWhatsapp, FaYoutube } from 'react-icons/fa';
import "../../styles/contactos.css";
import { Link } from "react-router-dom";
import FormularioContacto from "../../components/tienda/FormularioContacto";
import "../../styles/tienda.css";

// Objeto con íconos y colores para las redes sociales
const socialMediaIcons = {
  Facebook: { Icono: FaFacebookF, color: "#1877F2" },
  Instagram: { Icono: FaInstagram, color: "#E4405F" },
  Twitter: { Icono: FaTwitter, color: "#1DA1F2" },
  LinkedIn: { Icono: FaLinkedinIn, color: "#0A66C2" },
  YouTube: { Icono: FaYoutube, color: "#FF0000" },
  TikTok: { Icono: FaTiktok, color: "#000000" },
  Pinterest: { Icono: FaPinterestP, color: "#BD081C" },
  Snapchat: { Icono: FaSnapchatGhost, color: "#FFFC00" },
  WhatsApp: { Icono: FaWhatsapp, color: "#25D366" },
  Telegram: { Icono: FaTelegramPlane, color: "#26A5E4" },
  Reddit: { Icono: FaRedditAlien, color: "#FF4500" },
  Tumblr: { Icono: FaTumblr, color: "#36465D" },
  Flickr: { Icono: FaFlickr, color: "#FF0084" },
  Vimeo: { Icono: FaVimeoV, color: "#1AB7EA" },
  Spotify: { Icono: FaSpotify, color: "#1DB954" },
  Twitch: { Icono: FaTwitch, color: "#9146FF" },
  Discord: { Icono: FaDiscord, color: "#5865F2" },
  Medium: { Icono: FaMediumM, color: "#000000" },
  GitHub: { Icono: FaGithub, color: "#181717" },
  Behance: { Icono: FaBehance, color: "#1769FF" },
};

function ContactPage() {
  const { ubicaciones, getUbicaciones } = useUbicaciones();
  const { redesSociales, getRedesSociales } = useRedesSociales();

  useEffect(() => {
    // Carga de apoyo: si falla, la lista queda vacía y la página sigue funcionando
    getUbicaciones().catch(() => {});
    getRedesSociales().catch(() => {});
  }, [getRedesSociales, getUbicaciones]);

  return (
    <div className="contactPage">
      <div className="contactPage__container">
        <div className="contactPage__header">
          <h1 className="contactPage__title">Contáctanos</h1>
        </div>

        <div className="contactPage__content">
          <FormularioContacto />
          <div className="contactPage__info">
            {ubicaciones.length > 0 && (
              <div className="contactPage__locations">
                <h2 className="contactPage__sectionTitle">Ubicación</h2>
                <div className="contactPage__locationGrid">
                  {ubicaciones.map((ubicacion) => (
                    <Link
                      to="/mapa"
                      key={ubicacion._id}
                      className="contactPage__locationCard"
                    >
                      <div className="contactPage__locationIcon">
                        <FaMapMarkerAlt />
                      </div>
                      <div className="contactPage__locationDetails">
                        <h3>{ubicacion.nombre}</h3>
                        <p>{ubicacion.direccion}</p>
                        <p>
                          {ubicacion.ciudad}, {ubicacion.pais}
                        </p>
                        <p>CP: {ubicacion.codigoPostal}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {redesSociales.length > 0 && (
              <div className="contactPage__social">
                <h2 className="contactPage__sectionTitle">Redes Sociales</h2>
                <div className="contactPage__socialGrid">
                  {redesSociales.map((red) => {
                    const socialInfo = socialMediaIcons[red.plataforma] || {
                      icon: "link",
                      color: "#FF9800",
                    };
                    return (
                      <a
                        key={red._id}
                        href={red.enlace}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="contactPage__socialLink"
                        style={{
                          "--social-color": socialInfo.color,
                        }}
                      >
                        {socialInfo.Icono ? <socialInfo.Icono aria-hidden="true" /> : <FaGlobe aria-hidden="true" />}
                        <span>{red.plataforma}</span>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ContactPage;
