import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { esAdministrador, esTrabajador, nombreRol } from '../data/roles';
import Icono from './Icono.jsx';
import './MarcoApp.css';

function iniciales(nombre) {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('');
}

// Secciones del menú principal. `activa` decide cuál se resalta según la ruta.
function seccionesPara(rol) {
  return [
    { clave: 'inicio', ruta: '/inicio', texto: 'Inicio', icono: 'inicio', activa: (p) => p === '/inicio' },
    esTrabajador(rol) && {
      clave: 'usuarios',
      ruta: '/administracion/usuarios',
      texto: 'Usuarios',
      icono: 'perfil',
      activa: (p) => p.startsWith('/administracion/usuarios') && p !== '/administracion/usuarios/nuevo',
    },
    esTrabajador(rol) && {
      clave: 'crear-usuario',
      ruta: '/administracion/usuarios/nuevo',
      texto: 'Crear usuario',
      icono: 'usuarioMas',
      activa: (p) => p === '/administracion/usuarios/nuevo',
    },
    {
      clave: 'grupos',
      ruta: '/administracion/grupos',
      texto: 'Grupos',
      icono: 'usuarios',
      // Los estudiantes entran al feed de sus grupos desde acá; los trabajadores, desde Mis grupos.
      activa: (p) => p.startsWith('/administracion/grupos') || (!esTrabajador(rol) && p.startsWith('/inicio/grupos')),
    },
    esTrabajador(rol) && {
      clave: 'mis-grupos',
      ruta: '/mis-grupos',
      texto: 'Mis grupos',
      icono: 'usuarios',
      activa: (p) => p === '/mis-grupos',
    },
    esAdministrador(rol) && {
      clave: 'palabras',
      ruta: '/administracion/palabras',
      texto: 'Palabras inapropiadas',
      icono: 'bandera',
      activa: (p) => p.startsWith('/administracion/palabras'),
    },
    esTrabajador(rol) && {
      clave: 'turnos',
      ruta: '/administracion/turnos',
      texto: 'Turnos',
      icono: 'reloj',
      activa: (p) => p.startsWith('/administracion/turnos'),
    },
  ].filter(Boolean);
}

// Marco de todas las pantallas con sesión iniciada.
// Mobile-first: en el celular, barra con menú hamburguesa (abre el menú lateral
// como cajón) y menú inferior con el botón de publicar; desde 768px, barra
// completa con buscador y botón Publicar; desde 1024px, menú lateral fijo.
// - `onPublicar`: qué hacer al tocar Publicar (por defecto, ir al inicio y abrir el formulario).
// - `lateralExtra`: contenido que va debajo del menú lateral (ej.: Mis grupos).
function MarcoApp({ children, onPublicar, lateralExtra = null }) {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [cuentaAbierta, setCuentaAbierta] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [aviso, setAviso] = useState('');

  const nombreCompleto = `${usuario.nombre} ${usuario.apellido || ''}`.trim();
  const rol = nombreRol(usuario.rol);
  const secciones = seccionesPara(usuario.rol);

  useEffect(() => {
    if (!aviso) return undefined;
    const temporizador = setTimeout(() => setAviso(''), 2500);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  // El cajón y el menú de la cuenta se cierran con Escape.
  useEffect(() => {
    if (!menuAbierto && !cuentaAbierta) return undefined;
    const alPresionar = (event) => {
      if (event.key !== 'Escape') return;
      setMenuAbierto(false);
      setCuentaAbierta(false);
    };
    document.addEventListener('keydown', alPresionar);
    return () => document.removeEventListener('keydown', alPresionar);
  }, [menuAbierto, cuentaAbierta]);

  // Con el cajón abierto, la página de atrás no se desplaza.
  useEffect(() => {
    if (!menuAbierto) return undefined;
    const scrollOriginal = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = scrollOriginal; };
  }, [menuAbierto]);

  const proximamente = () => setAviso('Disponible en los próximos sprints');
  const cerrarMenu = () => setMenuAbierto(false);

  function publicar() {
    if (onPublicar) onPublicar();
    else navigate('/inicio', { state: { publicar: true } });
  }

  async function salir() {
    setSaliendo(true);
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="marco">
      <header className="marco__barra">
        <div className="marco__barra-interior">
          <button
            type="button"
            className="marco__icono marco__hamburguesa"
            aria-label="Abrir menú"
            aria-expanded={menuAbierto}
            aria-controls="marco-menu"
            onClick={() => setMenuAbierto(true)}
          >
            <Icono nombre="menu" tamano={26} />
          </button>

          <Link to="/inicio" className="marco__logo" aria-label="TUMO NET, ir al inicio">
            TUMO<span>NET</span>
          </Link>

          <button type="button" className="marco__busqueda" onClick={proximamente}>
            <Icono nombre="buscar" tamano={18} />
            <span>Buscar personas, proyectos o talleres…</span>
          </button>

          <div className="marco__acciones">
            <button type="button" className="marco__publicar" onClick={publicar}>
              <Icono nombre="mas" tamano={18} />
              Publicar
            </button>
            <button
              type="button"
              className="marco__icono marco__solo-movil"
              aria-label="Buscar"
              onClick={proximamente}
            >
              <Icono nombre="buscar" tamano={26} />
            </button>
            <button
              type="button"
              className="marco__icono marco__icono--notificacion"
              aria-label="Notificaciones"
              onClick={proximamente}
            >
              <Icono nombre="campana" tamano={26} />
            </button>
            <button
              type="button"
              className="marco__cuenta"
              aria-label="Mi cuenta"
              aria-expanded={cuentaAbierta}
              onClick={() => setCuentaAbierta((abierta) => !abierta)}
            >
              <span className="marco__avatar" aria-hidden="true">{iniciales(nombreCompleto)}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="marco__cuerpo">
        {menuAbierto && (
          <div className="marco__velo" role="presentation" onClick={cerrarMenu} />
        )}

        {/* Menú lateral: fijo desde 1024px, cajón deslizable en pantallas chicas */}
        <aside
          id="marco-menu"
          className={`marco__lateral ${menuAbierto ? 'marco__lateral--abierto' : ''}`}
          aria-label="Menú principal"
        >
          <div className="marco__usuario">
            <span className="marco__avatar marco__avatar--grande" aria-hidden="true">
              {iniciales(nombreCompleto)}
            </span>
            <div className="marco__usuario-datos">
              <p className="marco__usuario-nombre">{nombreCompleto}</p>
              <p className="marco__usuario-rol">{rol}</p>
            </div>
            <button
              type="button"
              className="marco__icono marco__cerrar-menu"
              aria-label="Cerrar menú"
              onClick={cerrarMenu}
            >
              <Icono nombre="cerrar" tamano={24} />
            </button>
          </div>

          <nav className="marco__nav" aria-label="Navegación principal">
            {secciones.map((seccion) => {
              const activa = seccion.activa(pathname);
              return (
                <Link
                  key={seccion.clave}
                  to={seccion.ruta}
                  className={`marco__nav-item ${activa ? 'marco__nav-item--activo' : ''}`}
                  aria-current={activa ? 'page' : undefined}
                  onClick={cerrarMenu}
                >
                  <Icono nombre={seccion.icono} tamano={22} />
                  {seccion.texto}
                </Link>
              );
            })}
            <button type="button" className="marco__nav-item" onClick={proximamente}>
              <Icono nombre="buscar" tamano={22} />
              Buscar
            </button>
            <button type="button" className="marco__nav-item" onClick={proximamente}>
              <Icono nombre="campana" tamano={22} />
              Comunicados
            </button>
            <button type="button" className="marco__nav-item" onClick={proximamente}>
              <Icono nombre="perfil" tamano={22} />
              Mi perfil
            </button>
            <hr className="marco__separador" />
            <button
              type="button"
              className="marco__nav-item marco__nav-item--salir"
              onClick={salir}
              disabled={saliendo}
            >
              <Icono nombre="salir" tamano={22} />
              {saliendo ? 'Cerrando sesión…' : 'Cerrar sesión'}
            </button>
          </nav>

          {lateralExtra && (
            // Al elegir un enlace del contenido extra (ej.: un grupo) se cierra el cajón.
            <div onClick={(event) => event.target.closest('a') && cerrarMenu()}>
              {lateralExtra}
            </div>
          )}
        </aside>

        <div className="marco__contenido">{children}</div>
      </div>

      {/* Menú inferior (solo en el celular) */}
      <nav className="marco__menu-inferior" aria-label="Accesos rápidos">
        <Link
          to="/inicio"
          className={`marco__menu-item ${pathname === '/inicio' ? 'marco__menu-item--activo' : ''}`}
          aria-current={pathname === '/inicio' ? 'page' : undefined}
        >
          <Icono nombre="inicio" tamano={26} />
          Inicio
        </Link>
        <button type="button" className="marco__menu-item" onClick={proximamente}>
          <Icono nombre="buscar" tamano={26} />
          Buscar
        </button>
        <button type="button" className="marco__menu-publicar" aria-label="Nueva publicación" onClick={publicar}>
          <Icono nombre="mas" tamano={30} />
        </button>
        <button type="button" className="marco__menu-item" onClick={proximamente}>
          <Icono nombre="campana" tamano={26} />
          Comunicados
        </button>
        <button
          type="button"
          className="marco__menu-item"
          onClick={() => setCuentaAbierta(true)}
          aria-expanded={cuentaAbierta}
        >
          <Icono nombre="perfil" tamano={26} />
          Perfil
        </button>
      </nav>

      {/* Mi cuenta: hoja inferior en el celular, menú desplegable en la web */}
      {cuentaAbierta && (
        <div className="marco__cuenta-fondo" onClick={() => setCuentaAbierta(false)}>
          <section
            className="marco__cuenta-hoja"
            role="dialog"
            aria-modal="true"
            aria-label="Mi cuenta"
            onClick={(event) => event.stopPropagation()}
          >
            <span className="marco__avatar marco__avatar--hoja" aria-hidden="true">
              {iniciales(nombreCompleto)}
            </span>
            <p className="marco__cuenta-nombre">{nombreCompleto}</p>
            <p className="marco__cuenta-email">{usuario.email}</p>
            <span className="marco__cuenta-rol">{rol}</span>
            <button type="button" className="marco__cuenta-salir" onClick={salir} disabled={saliendo}>
              <Icono nombre="salir" tamano={20} />
              {saliendo ? 'Cerrando sesión…' : 'Cerrar sesión'}
            </button>
            <button type="button" className="marco__cuenta-cerrar" onClick={() => setCuentaAbierta(false)}>
              Cerrar
            </button>
          </section>
        </div>
      )}

      {aviso && <p className="marco__aviso" role="status">{aviso}</p>}
    </div>
  );
}

export default MarcoApp;
