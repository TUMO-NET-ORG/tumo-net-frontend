import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { esAdministrador, esTrabajador, nombreRol } from '../data/roles';
import Icono from './Icono.jsx';
import '../pages/auth.css';
import './AdminLayout.css';

function iniciales(nombre) {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('');
}

// Marco de las pantallas de administración (usuarios, grupos, palabras):
// barra superior con el logo, las secciones y la cuenta.
// Con `formulario`, el contenido va en una tarjeta de formulario
// (alta y edición) en lugar del panel de marca de las pantallas de acceso.
function AdminLayout({ children, formulario = false, amplio = false }) {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [saliendo, setSaliendo] = useState(false);
  const navRef = useRef(null);

  // En el celular las secciones se desplazan: se muestra la activa.
  useEffect(() => {
    // Se mueve solo la fila de secciones (scrollIntoView movería toda la página).
    const nav = navRef.current;
    const activa = nav?.querySelector('.admin__nav-item.active');
    if (!nav || !activa) return;
    nav.scrollLeft = activa.offsetLeft - (nav.clientWidth - activa.offsetWidth) / 2;
  }, [location.pathname]);

  const nombreCompleto = `${usuario.nombre} ${usuario.apellido || ''}`.trim();

  const secciones = [
    esTrabajador(usuario.rol) && { ruta: '/administracion/usuarios', texto: 'Usuarios' },
    { ruta: '/administracion/grupos', texto: 'Grupos' },
    esTrabajador(usuario.rol) && { ruta: '/administracion/turnos', texto: 'Turnos' },
    esAdministrador(usuario.rol) && { ruta: '/administracion/palabras', texto: 'Palabras inapropiadas' },
  ].filter(Boolean);

  async function salir() {
    setSaliendo(true);
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="admin">
      <header className="admin__barra">
        <div className="admin__barra-interior">
          <Link to="/inicio" className="admin__logo" aria-label="Ir al inicio">
            TUMO<span>NET</span>
          </Link>
          {esTrabajador(usuario.rol) && <span className="admin__etiqueta">Administración</span>}

          <div className="admin__cuenta">
            <span className="admin__avatar" aria-hidden="true">{iniciales(nombreCompleto)}</span>
            <span className="admin__cuenta-datos">
              <strong>{nombreCompleto}</strong>
              <small>{nombreRol(usuario.rol)}</small>
            </span>
            <button
              type="button"
              className="admin__salir"
              onClick={salir}
              disabled={saliendo}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <Icono nombre="salir" tamano={20} />
            </button>
          </div>
        </div>

        <nav className="admin__nav" aria-label="Secciones de administración">
          <div className="admin__nav-interior" ref={navRef}>
            <NavLink to="/inicio" className="admin__nav-item">
              <Icono nombre="inicio" tamano={18} />
              Inicio
            </NavLink>
            {secciones.map((seccion) => (
              <NavLink key={seccion.ruta} to={seccion.ruta} className="admin__nav-item">
                {seccion.texto}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      {formulario ? (
        <div className="admin__contenido-formulario">
          <main className={`admin__tarjeta ${amplio ? 'admin__tarjeta--amplia' : ''}`}>
            {children}
          </main>
        </div>
      ) : (
        children
      )}
    </div>
  );
}

export default AdminLayout;
