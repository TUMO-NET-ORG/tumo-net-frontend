import { Fragment, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { borrarGrupo, listarGrupos, obtenerGrupo } from '../services/gruposService.js';
import AdminLayout from '../components/AdminLayout.jsx';
import ChipsFiltros from '../components/ChipsFiltros.jsx';
import { useAuth } from '../context/useAuth';
import { esTrabajador } from '../data/roles';
import './AdministrarGrupos.css';

const TIPOS = { turno: 'Turno', personalizado: 'Personalizado' };

function AdministrarGrupos() {
  const navigate = useNavigate();
  const { usuario } = useAuth();
  // Los estudiantes ven solo sus grupos (lo filtra el backend) y no crean grupos.
  const trabajador = esTrabajador(usuario?.rol);
  const [buscar, setBuscar] = useState('');
  const [buscarAplicada, setBuscarAplicada] = useState('');
  const [pagina, setPagina] = useState(1);
  const [tipo, setTipo] = useState(''); // CU18: '' (todos), 'turno' o 'personalizado'
  const [grupos, setGrupos] = useState([]);
  const [paginacion, setPaginacion] = useState({ pagina: 1, totalPaginas: 0, total: 0 });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [borrando, setBorrando] = useState(null);
  const [grupoExpandido, setGrupoExpandido] = useState(null);
  const [detalleGrupo, setDetalleGrupo] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [grupoAEliminar, setGrupoAEliminar] = useState(null);

  // Busca mientras se escribe: espera a que se deje de tipear un momento
  // para no mandar un request por cada tecla.
  useEffect(() => {
    const espera = setTimeout(() => {
      const texto = buscar.trim();
      if (texto === buscarAplicada) return;
      setPagina(1);
      setBuscarAplicada(texto);
    }, 300);
    return () => clearTimeout(espera);
  }, [buscar, buscarAplicada]);

  useEffect(() => {
    let cancelado = false;
    async function cargar() {
      setCargando(true);
      setError('');
      try {
        const datos = await listarGrupos({
          pagina,
          limite: 20,
          ...(buscarAplicada ? { buscar: buscarAplicada } : {}),
          ...(tipo ? { tipo } : {}),
        });
        if (!cancelado) {
          setGrupos(datos.grupos);
          setPaginacion(datos.paginacion);
        }
      } catch (err) {
        if (!cancelado) {
          setError(err.response?.status === 403
            ? 'No tenés permisos para gestionar grupos'
            : 'No se pudo cargar el listado de grupos');
        }
      } finally {
        if (!cancelado) setCargando(false);
      }
    }
    cargar();
    return () => { cancelado = true; };
  }, [pagina, buscarAplicada, tipo]);

  // Enter aplica la búsqueda en el momento, sin esperar
  function buscarGrupos(event) {
    event.preventDefault();
    const texto = buscar.trim();
    if (texto === buscarAplicada) return;
    setPagina(1);
    setBuscarAplicada(texto);
  }

  async function confirmarEliminacion() {
    setBorrando(grupoAEliminar.id);
    setError('');
    try {
      await borrarGrupo(grupoAEliminar.id);
      setGrupos((actuales) => actuales.filter((actual) => actual.id !== grupoAEliminar.id));
      setGrupoAEliminar(null);
    } catch (err) {
      // Se cierra la confirmación para que el error quede a la vista.
      setGrupoAEliminar(null);
      setError(
        err.response?.data?.error === 'GRUPO_NO_ENCONTRADO'
          ? 'El grupo no existe o ya fue eliminado'
          : err.response?.status === 403
            ? 'No tenés permisos para eliminar este grupo'
            : err.response?.data?.mensaje || 'No se pudo eliminar el grupo',
      );
    } finally {
      setBorrando(null);
    }
  }

  async function alternarDetalle(grupoId) {
    if (grupoExpandido === grupoId) {
      setGrupoExpandido(null);
      setDetalleGrupo(null);
      return;
    }

    setGrupoExpandido(grupoId);
    setDetalleGrupo(null);
    setCargandoDetalle(true);
    try {
      const datos = await obtenerGrupo(grupoId);
      setDetalleGrupo(datos.grupo);
    } catch {
      setError('No se pudo cargar el detalle del grupo');
      setGrupoExpandido(null);
    } finally {
      setCargandoDetalle(false);
    }
  }

  function cambiarTipo(nuevoTipo) {
    setPagina(1);
    setTipo(nuevoTipo);
  }

  function quitarBusqueda() {
    setPagina(1);
    setBuscar('');
    setBuscarAplicada('');
  }

  const chips = [
    buscarAplicada && { clave: 'buscar', etiqueta: `“${buscarAplicada}”`, quitar: quitarBusqueda },
    tipo && { clave: 'tipo', etiqueta: TIPOS[tipo], quitar: () => cambiarTipo('') },
  ].filter(Boolean);

  return (
    <AdminLayout>
      <main className="grupos">
        <header className="grupos__encabezado">
          <div>
            <h1>{trabajador ? 'Grupos' : 'Mis grupos'}</h1>
            <p>{trabajador ? 'Organizá grupos, responsables e integrantes.' : 'Los grupos de los que formás parte.'}</p>
          </div>
          {trabajador && (
            <Link className="grupos__crear" to="/administracion/grupos/nuevo">
              Crear grupo
            </Link>
          )}
        </header>

        <form className="grupos__filtros" onSubmit={buscarGrupos}>
          <label>
            Buscar grupo
            <input
              type="search"
              value={buscar}
              onChange={(event) => setBuscar(event.target.value)}
              placeholder="Nombre del grupo"
            />
          </label>
          <label className="grupos__filtro-tipo">
            Tipo
            <select
              value={tipo}
              onChange={(event) => cambiarTipo(event.target.value)}
            >
              <option value="">Todos</option>
              {Object.entries(TIPOS).map(([codigo, nombre]) => (
                <option key={codigo} value={codigo}>{nombre}</option>
              ))}
            </select>
          </label>
        </form>

        <ChipsFiltros
          chips={chips}
          onLimpiar={() => {
            quitarBusqueda();
            cambiarTipo('');
          }}
        />

        {error && <p className="grupos__error" role="alert">{error}</p>}
        {/* Mientras se busca se deja la tabla anterior, así no parpadea en cada tecla */}
        {cargando && grupos.length === 0 ? (
          <p className="grupos__estado">Cargando grupos…</p>
        ) : grupos.length === 0 ? (
          <p className="grupos__estado">No se encontraron grupos.</p>
        ) : (
          <>
            <div className="grupos__tabla-contenedor">
              <table className="grupos__tabla">
                <thead>
                  <tr><th>Grupo</th><th>Descripción</th><th>Integrantes</th><th>Acciones</th></tr>
                </thead>
                <tbody>
                  {grupos.map((grupo) => (
                    <Fragment key={grupo.id}>
                      <tr>
                      <td data-label="Grupo">
                        <button
                          type="button"
                          className="grupos__nombre"
                          onClick={() => alternarDetalle(grupo.id)}
                          aria-expanded={grupoExpandido === grupo.id}
                        >
                          <strong>
                            {grupo.nombre}
                            {grupo.tipo === 'turno' && <span className="grupos__tipo">Turno</span>}
                          </strong>
                          <small>{grupoExpandido === grupo.id ? 'Ocultar integrantes' : 'Ver integrantes'}</small>
                        </button>
                      </td>
                      <td data-label="Descripción">{grupo.descripcion || '—'}</td>
                      <td data-label="Integrantes">{grupo.cantidad_integrantes}</td>
                      <td>
                        <div className="grupos__acciones">
                          <button
                            type="button"
                            className="grupos__editar"
                            onClick={() => navigate(`/administracion/grupos/${grupo.id}`)}
                          >
                            Ver detalle
                          </button>
                          {/* Editar y eliminar: admin y superadmin en todos; staff y tutor
                              solo donde son responsables (lo indica el backend). */}
                          {grupo.puedeGestionar && (
                            <button
                              type="button"
                              className="grupos__editar"
                              onClick={() => navigate(`/administracion/grupos/${grupo.id}/editar`)}
                            >
                              Editar
                            </button>
                          )}
                          {/* CU18: los grupos de turno no se pueden eliminar */}
                          {grupo.puedeGestionar && grupo.tipo !== 'turno' && (
                            <button
                              type="button"
                              className="grupos__eliminar"
                              disabled={borrando === grupo.id}
                              onClick={() => setGrupoAEliminar(grupo)}
                            >
                              {borrando === grupo.id ? 'Eliminando…' : 'Eliminar'}
                            </button>
                          )}
                        </div>
                      </td>
                      </tr>
                      {grupoExpandido === grupo.id && (
                        <tr className="grupos__detalle">
                          <td colSpan="4">
                            {cargandoDetalle ? (
                              <p>Cargando integrantes…</p>
                            ) : detalleGrupo ? (
                              <>
                                <h3>Responsables</h3>
                                <ul>
                                  {detalleGrupo.responsables.map((usuario) => (
                                    <li key={usuario.id}>{usuario.nombre} {usuario.apellido}</li>
                                  ))}
                                </ul>
                                <h3>Integrantes</h3>
                                <ul>
                                  {detalleGrupo.integrantes.length === 0
                                    ? <li>No hay integrantes asignados.</li>
                                    : detalleGrupo.integrantes.map((usuario) => (
                                      <li key={usuario.id}>{usuario.nombre} {usuario.apellido}</li>
                                    ))}
                                </ul>
                              </>
                            ) : null}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="grupos__paginacion">
              <span>Página {paginacion.pagina} de {paginacion.totalPaginas || 1} — {paginacion.total} grupos</span>
              <div>
                <button type="button" disabled={pagina <= 1} onClick={() => setPagina((actual) => actual - 1)}>
                  Anterior
                </button>
                <button type="button" disabled={pagina >= paginacion.totalPaginas} onClick={() => setPagina((actual) => actual + 1)}>
                  Siguiente
                </button>
              </div>
            </footer>
          </>
        )}

        {grupoAEliminar && (
          <div className="grupos__modal-fondo" role="presentation">
            <section className="grupos__modal" role="dialog" aria-modal="true" aria-labelledby="eliminar-grupo-titulo">
              <h2 id="eliminar-grupo-titulo">Confirmar eliminación</h2>
              <p>
                ¿Querés eliminar el grupo <strong>{grupoAEliminar.nombre}</strong>?
              </p>
              <p>Sus integrantes quedarán desvinculados y el grupo dejará de aparecer en el listado.</p>
              <div className="grupos__modal-acciones">
                <button
                  type="button"
                  className="grupos__cancelar"
                  onClick={() => setGrupoAEliminar(null)}
                  disabled={borrando === grupoAEliminar.id}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="grupos__eliminar"
                  onClick={confirmarEliminacion}
                  disabled={borrando === grupoAEliminar.id}
                >
                  {borrando === grupoAEliminar.id ? 'Eliminando…' : 'Eliminar grupo'}
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </AdminLayout>
  );
}

export default AdministrarGrupos;
