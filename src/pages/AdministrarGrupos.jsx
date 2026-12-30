import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  borrarGrupo,
  importarGrupos,
  listarGrupos,
  listarMisGrupos,
  obtenerGrupo,
  previsualizarImportacionGrupos,
} from '../services/gruposService.js';

import AdminLayout from '../components/AdminLayout.jsx';
import ChipsFiltros from '../components/ChipsFiltros.jsx';
import { useAuth } from '../context/useAuth';
import { esAdministrador, esTrabajador } from '../data/roles';
import './AdministrarGrupos.css';

const TIPOS = { turno: 'Turno', personalizado: 'Personalizado' };
const OPERACIONES_IMPORTACION = [
  {
    valor: 'agregar',
    etiqueta: 'Agregar grupos e integrantes',
    ayuda: 'XLSX con hojas Grupos (nombre, descripcion) e Integrantes (nombre_grupo, email, tipo). '
      + 'Los grupos nuevos necesitan un responsable activo; en los existentes se agregan personas sin quitar las actuales.',
  },
  {
    valor: 'desvincular',
    etiqueta: 'Desvincular integrantes',
    ayuda: 'Una hoja Integrantes con nombre_grupo y email. Quita solo la pertenencia; no borra usuarios ni grupos. '
      + 'El grupo debe ser personalizado, estar activo y conservar al menos un responsable.',
  },
  {
    valor: 'trasladar',
    etiqueta: 'Trasladar integrantes',
    ayuda: 'Una hoja Traslados con grupo_origen, grupo_destino, email y tipo_destino '
      + '(responsable o integrante). Los grupos deben ser personalizados y activos; las personas deben estar activas. '
      + 'El traslado quita el acceso a las publicaciones del grupo de origen.',
  },
];

function textoResumenImportacion(operacion, resumen) {
  if (operacion === 'desvincular') {
    return `${resumen.integrantesDesvinculados} integrantes se desvincularán; `
      + `${resumen.integrantesYaDesvinculados} ya no pertenecían al grupo; `
      + `${resumen.filasDuplicadas} filas duplicadas omitidas.`;
  }
  if (operacion === 'trasladar') {
    return `${resumen.integrantesTrasladados} integrantes se trasladarán; `
      + `${resumen.integrantesAgregados} se agregarán al destino; `
      + `${resumen.integrantesYaEnDestino} ya pertenecían al destino; `
      + `${resumen.responsablesPromovidos} serán promovidos a responsable.`;
  }
  return `${resumen.gruposNuevos} grupos nuevos; `
    + `${resumen.gruposExistentes} grupos existentes; `
    + `${resumen.integrantesNuevos} integrantes nuevos; `
    + `${resumen.integrantesExistentes} ya pertenecen al grupo; `
    + `${resumen.responsablesPromovidos} cambios a responsable.`;
}

function textoResultadoImportacion(operacion, resultado) {
  if (operacion === 'desvincular') {
    return `Desvinculación completada: ${resultado.integrantesDesvinculados} integrantes desvinculados.`;
  }
  if (operacion === 'trasladar') {
    return `Traslado completado: ${resultado.integrantesTrasladados} integrantes trasladados; `
      + `${resultado.integrantesAgregados} agregados al destino; `
      + `${resultado.integrantesYaEnDestino} ya pertenecían al destino; `
      + `${resultado.responsablesPromovidos} promovidos a responsable.`;
  }
  return `Importación completada: ${resultado.gruposNuevos} grupos nuevos, `
    + `${resultado.integrantesNuevos} integrantes agregados, `
    + `${resultado.responsablesPromovidos} responsables promovidos`;
}

function AdministrarGrupos() {
  const navigate = useNavigate();
  const { usuario } = useAuth();
  // Los estudiantes ven solo sus grupos (lo filtra el backend) y no crean grupos.
  const trabajador = esTrabajador(usuario?.rol);
  const puedeImportar = usuario?.rol === 'administrador' || usuario?.rol === 'superadmin';
  const archivoImportacionRef = useRef(null);
  const administrador = esAdministrador(usuario?.rol);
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
  const [operacionImportacion, setOperacionImportacion] = useState('agregar');
  const [archivoImportacion, setArchivoImportacion] = useState(null);
  const [previsualizacion, setPrevisualizacion] = useState(null);
  const [procesandoImportacion, setProcesandoImportacion] = useState(false);
  const [errorImportacion, setErrorImportacion] = useState('');
  const [avisoImportacion, setAvisoImportacion] = useState('');
  const [revision, setRevision] = useState(0);
  // Ids de los grupos donde el usuario es responsable o integrante: solo en esos
  // ve "Ver feed" (admin y superadmin lo ven en todos).
  const [misGruposIds, setMisGruposIds] = useState(() => new Set());

  useEffect(() => {
    if (administrador || !trabajador) return undefined;
    let cancelado = false;
    listarMisGrupos()
      .then((datos) => {
        if (!cancelado) setMisGruposIds(new Set(datos.grupos.map((grupo) => Number(grupo.id))));
      })
      .catch(() => {
        // Sin la lista no se muestra "Ver feed"; el resto del listado sigue andando.
      });
    return () => { cancelado = true; };
  }, [administrador, trabajador]);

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
  }, [pagina, buscarAplicada, tipo, revision]);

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

  function seleccionarArchivoImportacion(event) {
    setArchivoImportacion(event.target.files?.[0] || null);
    setPrevisualizacion(null);
    setErrorImportacion('');
    setAvisoImportacion('');
  }

  function cambiarOperacionImportacion(event) {
    setOperacionImportacion(event.target.value);
    setArchivoImportacion(null);
    setPrevisualizacion(null);
    setErrorImportacion('');
    setAvisoImportacion('');
    if (archivoImportacionRef.current) archivoImportacionRef.current.value = '';
  }

  async function validarArchivoImportacion(event) {
    event.preventDefault();
    setErrorImportacion('');
    setAvisoImportacion('');
    setPrevisualizacion(null);
    if (!archivoImportacion) {
      setErrorImportacion('Seleccioná un archivo .xlsx para validar');
      return;
    }
    if (!archivoImportacion.name.toLowerCase().endsWith('.xlsx')) {
      setErrorImportacion('Solo se permiten archivos con extensión .xlsx');
      return;
    }

    setProcesandoImportacion(true);
    try {
      const preview = await previsualizarImportacionGrupos(archivoImportacion, operacionImportacion);
      setPrevisualizacion(preview);
    } catch (err) {
      setErrorImportacion(err.response?.data?.mensaje || 'No se pudo validar el archivo');
    } finally {
      setProcesandoImportacion(false);
    }
  }

  async function confirmarImportacion() {
    if (!archivoImportacion || !previsualizacion?.valido) return;
    setProcesandoImportacion(true);
    setErrorImportacion('');
    try {
      const resultado = await importarGrupos(archivoImportacion, operacionImportacion);
      setAvisoImportacion(textoResultadoImportacion(operacionImportacion, resultado));
      setArchivoImportacion(null);
      setPrevisualizacion(null);
      if (archivoImportacionRef.current) archivoImportacionRef.current.value = '';
      setPagina(1);
      setBuscar('');
      setBuscarAplicada('');
      setTipo('');
      setRevision((actual) => actual + 1);
    } catch (err) {
      const errores = err.response?.data?.errores;
      if (Array.isArray(errores) && errores.length > 0) {
        setPrevisualizacion({ valido: false, errores, resumen: null });
      } else {
        setPrevisualizacion(null);
      }
      setErrorImportacion(err.response?.data?.mensaje || 'No se pudo importar el archivo');
    } finally {
      setProcesandoImportacion(false);
    }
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

        {puedeImportar && (
          <section className="grupos__importar-seccion" aria-labelledby="importar-grupos-titulo">
            <h2 id="importar-grupos-titulo">Operaciones masivas de grupos e integrantes</h2>
            <fieldset className="grupos__importar-operaciones" disabled={procesandoImportacion}>
              <legend>Elegí una acción</legend>
              {OPERACIONES_IMPORTACION.map((operacion) => (
                <label
                  key={operacion.valor}
                  className={`grupos__importar-opcion${operacionImportacion === operacion.valor
                    ? ' grupos__importar-opcion--activa'
                    : ''}`}
                >
                  <input
                    type="radio"
                    name="operacion-importacion"
                    value={operacion.valor}
                    checked={operacionImportacion === operacion.valor}
                    onChange={cambiarOperacionImportacion}
                  />
                  {operacion.etiqueta}
                </label>
              ))}
            </fieldset>
            <form className="grupos__importar-formulario" onSubmit={validarArchivoImportacion}>
              <div className="grupos__archivo-selector">
                <input
                  id="archivo-grupos"
                  ref={archivoImportacionRef}
                  type="file"
                  accept=".xlsx"
                  className="grupos__archivo-input"
                  disabled={procesandoImportacion}
                  onChange={seleccionarArchivoImportacion}
                />
                <label className="grupos__archivo-boton" htmlFor="archivo-grupos">
                  Seleccionar archivo
                </label>
                <span className="grupos__archivo-nombre">
                  {archivoImportacion?.name || 'Ningún archivo seleccionado'}
                </span>
              </div>
              <button className="grupos__buscar grupos__importar-validar" type="submit" disabled={procesandoImportacion}>
                {procesandoImportacion ? 'Validando…' : 'Validar archivo'}
              </button>
              <small className="grupos__importar-ayuda">
                {OPERACIONES_IMPORTACION.find((operacion) => operacion.valor === operacionImportacion).ayuda}
                {' '}Máximo 10.000 filas de datos por hoja; encabezados obligatorios en la primera fila.
              </small>
            </form>
            {errorImportacion && <p className="grupos__error" role="alert">{errorImportacion}</p>}
            {avisoImportacion && <p className="grupos__estado" role="status">{avisoImportacion}</p>}
            {previsualizacion && (
              <section className="grupos__importar-resultado">
                {previsualizacion.valido ? (
                  <>
                    <h3>Validación correcta</h3>
                    <p>
                      {textoResumenImportacion(operacionImportacion, previsualizacion.resumen)}
                    </p>
                    <button
                      type="button"
                      className="grupos__crear"
                      disabled={procesandoImportacion}
                      onClick={confirmarImportacion}
                    >
                      {procesandoImportacion
                        ? 'Procesando…'
                        : operacionImportacion === 'desvincular'
                          ? 'Confirmar desvinculación'
                          : operacionImportacion === 'trasladar'
                            ? 'Confirmar traslado'
                            : 'Confirmar importación'}
                    </button>
                  </>
                ) : (
                  <>
                    <h3>Hay que corregir el archivo antes de continuar</h3>
                    <ul className="grupos__importar-errores" role="alert">
                      {previsualizacion.errores.map((detalle, indice) => (
                        <li key={`${detalle.hoja}-${detalle.fila}-${indice}`}>
                          {detalle.hoja && `${detalle.hoja}, fila ${detalle.fila}: `}
                          {detalle.mensaje}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </section>
            )}
          </section>
        )}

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
                  <tr>
                    <th>Grupo</th><th>Descripción</th><th>Integrantes</th>
                    {trabajador && <th>Acciones</th>}
                  </tr>
                </thead>
                <tbody>
                  {grupos.map((grupo) => (
                    <Fragment key={grupo.id}>
                      <tr>
                      <td data-label="Grupo">
                        {/* Los estudiantes van directo al feed del grupo tocando el nombre */}
                        {trabajador ? (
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
                        ) : (
                          <Link className="grupos__nombre grupos__nombre--enlace" to={`/inicio/grupos/${grupo.id}`}>
                            <strong>
                              {grupo.nombre}
                              {grupo.tipo === 'turno' && <span className="grupos__tipo">Turno</span>}
                            </strong>
                          </Link>
                        )}
                      </td>
                      <td data-label="Descripción">{grupo.descripcion || '—'}</td>
                      <td data-label="Integrantes">{grupo.cantidad_integrantes}</td>
                      {trabajador && (
                      <td>
                        <div className="grupos__acciones">
                          <button
                            type="button"
                            className="grupos__editar"
                            onClick={() => navigate(`/administracion/grupos/${grupo.id}`)}
                          >
                            Ver detalle
                          </button>
                          {/* Admin y superadmin ven y moderan el feed de cualquier grupo;
                              el resto, solo el de los grupos donde es responsable o integrante. */}
                          {(administrador || misGruposIds.has(Number(grupo.id))) && (
                            <button
                              type="button"
                              className="grupos__editar"
                              onClick={() => navigate(`/inicio/grupos/${grupo.id}`)}
                            >
                              Ver feed
                            </button>
                          )}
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
                      )}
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
