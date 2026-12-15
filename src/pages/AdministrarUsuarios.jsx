import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { exportarUsuarios, listarUsuariosAdministracion } from '../services/usuariosService.js';
import { useAuth } from '../context/useAuth';
import { esAdministrador, puedeGestionarUsuario } from '../data/roles';
import AdminLayout from '../components/AdminLayout.jsx';
import ChipsFiltros from '../components/ChipsFiltros.jsx';
import FiltroTurnos from '../components/FiltroTurnos.jsx';
import { useTurnos } from '../hooks/useTurnos';
import './AdministrarUsuarios.css';

const TAMANIO_PAGINA = 20;
const ESPERA_BUSQUEDA_MS = 300;

function AdministrarUsuarios() {
  const navigate = useNavigate();
  const { usuario: usuarioAutenticado, roles, estados } = useAuth();
  const [busqueda, setBusqueda] = useState('');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [rol, setRol] = useState('');
  const [estado, setEstado] = useState('');
  const [turnosFiltro, setTurnosFiltro] = useState([]); // CU18: ninguno = todos
  const { turnos } = useTurnos();
  const [pagina, setPagina] = useState(1);
  const [usuarios, setUsuarios] = useState([]);
  const [paginacion, setPaginacion] = useState({
    pagina: 1,
    tamanioPagina: TAMANIO_PAGINA,
    total: 0,
    totalPaginas: 0,
  });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [confirmarExportacion, setConfirmarExportacion] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [errorExportacion, setErrorExportacion] = useState('');

  function nombreEstado(codigo) {
    return estados.find((estadoCatalogo) => estadoCatalogo.codigo === codigo)?.nombre || codigo;
  }

  function nombreRol(codigo) {
    return roles.find((rolCatalogo) => rolCatalogo.codigo === codigo)?.nombre || codigo;
  }

  useEffect(() => {
    let cancelado = false;

    async function cargarUsuarios() {
      setCargando(true);
      setError('');
      try {
        const datos = await listarUsuariosAdministracion({
          ...(busquedaAplicada ? { busqueda: busquedaAplicada } : {}),
          ...(rol ? { rol } : {}),
          ...(estado ? { estado } : {}),
          ...(turnosFiltro.length ? { turnos: turnosFiltro.join(',') } : {}),
          pagina,
          tamanioPagina: TAMANIO_PAGINA,
        });
        if (!cancelado) {
          setUsuarios(datos.usuarios);
          setPaginacion(datos.paginacion);
        }
      } catch (err) {
        if (!cancelado) {
          setError(
            err.response?.status === 403
              ? 'No tenés permisos para administrar usuarios'
              : 'No se pudo cargar el listado de usuarios',
          );
        }
      } finally {
        if (!cancelado) setCargando(false);
      }
    }

    cargarUsuarios();
    return () => {
      cancelado = true;
    };
  }, [busquedaAplicada, rol, estado, turnosFiltro, pagina]);

  // Busca mientras se escribe: espera a que se deje de tipear un momento para no
  // pedirle al servidor una búsqueda por cada letra.
  useEffect(() => {
    const texto = busqueda.trim();
    const temporizador = setTimeout(() => {
      if (texto !== busquedaAplicada) {
        setPagina(1);
        setBusquedaAplicada(texto);
      }
    }, ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(temporizador);
  }, [busqueda, busquedaAplicada]);

  function buscar(event) {
    event.preventDefault();
    setPagina(1);
    setBusquedaAplicada(busqueda.trim());
  }

  function cambiarRol(event) {
    setPagina(1);
    setRol(event.target.value);
  }

  function cambiarEstado(event) {
    setPagina(1);
    setEstado(event.target.value);
  }

  function cambiarTurnos(seleccion) {
    setPagina(1);
    setTurnosFiltro(seleccion);
  }

  function limpiarFiltros() {
    setPagina(1);
    setBusqueda('');
    setBusquedaAplicada('');
    setRol('');
    setEstado('');
    setTurnosFiltro([]);
  }

  // Exporta todos los usuarios que cumplen los filtros, no solo los de esta página.
  async function exportar() {
    setErrorExportacion('');
    setExportando(true);
    try {
      await exportarUsuarios({
        ...(busquedaAplicada ? { busqueda: busquedaAplicada } : {}),
        ...(rol ? { rol } : {}),
        ...(estado ? { estado } : {}),
        ...(turnosFiltro.length ? { turnos: turnosFiltro.join(',') } : {}),
      });
    } catch (err) {
      setErrorExportacion(
        err.response?.status === 429
          ? 'Llegaste al máximo de exportaciones por hora. Intentá nuevamente más tarde.'
          : err.response?.status === 403
            ? 'No tenés permisos para exportar usuarios'
            : 'No se pudo exportar el listado',
      );
    } finally {
      setConfirmarExportacion(false);
      setExportando(false);
    }
  }

  function quitarBusqueda() {
    setPagina(1);
    setBusqueda('');
    setBusquedaAplicada('');
  }

  const chips = [
    busquedaAplicada && { clave: 'busqueda', etiqueta: `“${busquedaAplicada}”`, quitar: quitarBusqueda },
    rol && { clave: 'rol', etiqueta: nombreRol(rol), quitar: () => { setPagina(1); setRol(''); } },
    estado && { clave: 'estado', etiqueta: nombreEstado(estado), quitar: () => { setPagina(1); setEstado(''); } },
    ...turnos.filter((turno) => turnosFiltro.includes(turno.id)).map((turno) => ({
      clave: `turno-${turno.id}`,
      etiqueta: `Turno ${turno.referencia}`,
      quitar: () => cambiarTurnos(turnosFiltro.filter((turnoId) => turnoId !== turno.id)),
    })),
  ].filter(Boolean);

  return (
    <AdminLayout>
      <main className="administracion">
        <header className="administracion__encabezado">
          <div>
            <h1>Usuarios</h1>
            <p>Administración individual de cuentas.</p>
          </div>
          <div className="administracion__botones">
            {esAdministrador(usuarioAutenticado?.rol) && (
              <button
                type="button"
                className="administracion__exportar"
                onClick={() => setConfirmarExportacion(true)}
                disabled={cargando || Boolean(error) || paginacion.total === 0}
              >
                Exportar CSV
              </button>
            )}
            <Link className="administracion__crear" to="/administracion/usuarios/nuevo">
              Crear usuario
            </Link>
          </div>
        </header>

        <form className="administracion__filtros" onSubmit={buscar}>
          <label>
            <span>Búsqueda</span>
            <input
              type="search"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Nombre, apellido o email"
            />
          </label>
          <label>
            <span>Rol</span>
            <select value={rol} onChange={cambiarRol}>
              <option value="">Todos los roles</option>
              {roles.map((rolCatalogo) => (
                <option key={rolCatalogo.codigo} value={rolCatalogo.codigo}>{rolCatalogo.nombre}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Estado</span>
            <select value={estado} onChange={cambiarEstado}>
              <option value="">Todos los estados</option>
              {estados.map((estadoCatalogo) => (
                <option key={estadoCatalogo.codigo} value={estadoCatalogo.codigo}>{estadoCatalogo.nombre}</option>
              ))}
            </select>
          </label>
          <FiltroTurnos turnos={turnos} valor={turnosFiltro} onChange={cambiarTurnos} />
          <button type="submit" className="administracion__buscar">Buscar</button>
        </form>

        <ChipsFiltros chips={chips} onLimpiar={limpiarFiltros} />

        {errorExportacion && <p className="administracion__error" role="alert">{errorExportacion}</p>}
        {error && <p className="administracion__error" role="alert">{error}</p>}

        {cargando ? (
          <p className="administracion__estado">Cargando usuarios…</p>
        ) : usuarios.length === 0 ? (
          <p className="administracion__estado">No se encontraron usuarios.</p>
        ) : (
          <>
            <div className="administracion__tabla-contenedor">
              <table className="administracion__tabla">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Email</th>
                    <th>Rol</th>
                    <th>Turnos</th>
                    <th>Estado</th>
                    <th><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map((usuario) => (
                    <tr key={usuario.id}>
                      <td data-label="Usuario">
                        <strong>{usuario.nombre} {usuario.apellido}</strong>
                      </td>
                      <td data-label="Email">{usuario.email}</td>
                      <td data-label="Rol">{nombreRol(usuario.rol)}</td>
                      <td data-label="Turnos">
                        {usuario.turnos?.length ? usuario.turnos.join(', ') : '—'}
                      </td>
                      <td data-label="Estado">
                        <span className={`administracion__estado-badge administracion__estado-badge--${usuario.estado}`}>
                          {nombreEstado(usuario.estado)}
                        </span>
                      </td>
                      <td>
                        {/* Editar si lo puede gestionar (rol de igual o menor nivel; a los
                            estudiantes, solo superadmin, admin y tutor). Si no, solo verlo. */}
                        <button
                          type="button"
                          className="administracion__editar"
                          onClick={() => navigate(`/administracion/usuarios/${usuario.id}/editar`)}
                        >
                          {puedeGestionarUsuario(usuarioAutenticado?.rol, usuario.rol) ? 'Editar' : 'Ver'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <footer className="administracion__paginacion">
              <span>
                Página {paginacion.pagina} de {paginacion.totalPaginas || 1}
                {' '}— {paginacion.total} usuarios
              </span>
              <div>
                <button
                  type="button"
                  disabled={pagina <= 1}
                  onClick={() => setPagina((actual) => actual - 1)}
                >
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={pagina >= paginacion.totalPaginas}
                  onClick={() => setPagina((actual) => actual + 1)}
                >
                  Siguiente
                </button>
              </div>
            </footer>
          </>
        )}

        {confirmarExportacion && (
          <div className="administracion__modal-fondo" role="presentation">
            <section className="administracion__modal" role="dialog" aria-modal="true" aria-labelledby="exportar-titulo">
              <h2 id="exportar-titulo">Exportar usuarios</h2>
              <p>
                Vas a descargar {paginacion.total === 1 ? '1 usuario' : `${paginacion.total} usuarios`}
                {chips.length > 0 ? ', según los filtros activos.' : '.'}
              </p>
              <p>El archivo contiene datos personales: guardalo en un lugar seguro, no lo compartas y borralo cuando no lo necesites.</p>
              <div className="administracion__modal-acciones">
                <button type="button" className="administracion__modal-cancelar" onClick={() => setConfirmarExportacion(false)} disabled={exportando}>
                  Cancelar
                </button>
                <button type="button" className="administracion__modal-confirmar" onClick={exportar} disabled={exportando}>
                  {exportando ? 'Exportando…' : 'Descargar'}
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </AdminLayout>
  );
}

export default AdministrarUsuarios;
