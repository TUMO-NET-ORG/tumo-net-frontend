import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { crearTurno, eliminarTurno, listarTurnos } from '../services/turnosService.js';
import { ROLES_GESTION_TURNOS } from '../data/roles';
import './AdministrarGrupos.css';
import AdminLayout from '../components/AdminLayout.jsx';
import './AdministrarTurnos.css';

const FORMULARIO_INICIAL = { referencia: '', nombre: '' };

// CU18: los trabajadores ven los turnos; solo el superadmin los crea, edita y elimina.
function AdministrarTurnos() {
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const puedeCrear = ROLES_GESTION_TURNOS.includes(usuario?.rol);
  const [turnoAEliminar, setTurnoAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [turnos, setTurnos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  // Error al cargar el listado (distinto del error al crear: si la carga falla
  // no se muestra la lista vacía, porque no se sabe si hay turnos o no).
  const [errorCarga, setErrorCarga] = useState('');
  const [form, setForm] = useState(FORMULARIO_INICIAL);
  const [erroresCampos, setErroresCampos] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [creado, setCreado] = useState('');

  useEffect(() => {
    let cancelado = false;
    async function cargar() {
      try {
        const datos = await listarTurnos();
        if (!cancelado) setTurnos(datos.turnos);
      } catch {
        if (!cancelado) setErrorCarga('No se pudo cargar el listado de turnos');
      } finally {
        if (!cancelado) setCargando(false);
      }
    }
    cargar();
    return () => { cancelado = true; };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((actual) => ({ ...actual, [name]: value }));
  }

  function mensajeCampo(campo) {
    return erroresCampos.find((detalle) => detalle.campo === campo)?.mensaje;
  }

  async function handleCrear(event) {
    event.preventDefault();
    setError('');
    setErroresCampos([]);
    setCreado('');
    setGuardando(true);
    try {
      const { turno } = await crearTurno({
        referencia: form.referencia.trim(),
        nombre: form.nombre.trim(),
      });
      // Se agrega a la lista manteniendo el orden por referencia, como lo devuelve el backend.
      setTurnos((actuales) => [...actuales, turno]
        .sort((a, b) => a.referencia.localeCompare(b.referencia, 'es', { numeric: true })));
      setForm(FORMULARIO_INICIAL);
      setCreado(`Se creó el turno ${turno.referencia} y su grupo.`);
    } catch (err) {
      const codigo = err.response?.data?.error;
      if (codigo === 'DATOS_INVALIDOS') {
        setErroresCampos(err.response.data.detalles || []);
        setError('Revisá los datos ingresados');
      } else if (codigo === 'TURNO_YA_EXISTE' || codigo === 'GRUPO_YA_EXISTE') {
        // GRUPO_YA_EXISTE: el turno crea su grupo y ya hay un grupo con ese nombre.
        setError(err.response.data.mensaje || 'Ya existe un turno con esa referencia');
      } else if (err.response?.status === 403) {
        setError('No tenés permisos para crear turnos');
      } else {
        setError('No se pudo crear el turno');
      }
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarEliminacion() {
    setEliminando(true);
    setError('');
    setCreado('');
    try {
      await eliminarTurno(turnoAEliminar.id);
      setTurnos((actuales) => actuales.filter((t) => t.id !== turnoAEliminar.id));
      setCreado(`Se eliminó el turno ${turnoAEliminar.referencia} y su grupo.`);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo eliminar el turno');
    } finally {
      // Se cierra la confirmación para que el resultado quede a la vista.
      setTurnoAEliminar(null);
      setEliminando(false);
    }
  }

  return (
    <AdminLayout>
      <main className="grupos">
        <header className="grupos__encabezado">
          <div>
            <h1>Turnos</h1>
          </div>
        </header>

        {puedeCrear ? (
          <>
          <form className="grupos__filtros turnos__alta" onSubmit={handleCrear}>
            <label>
              Referencia
              <input
                name="referencia"
                value={form.referencia}
                onChange={handleChange}
                placeholder="G1"
                maxLength={20}
                required
              />
              {mensajeCampo('referencia') && (
                <p className="turnos__campo-error">{mensajeCampo('referencia')}</p>
              )}
            </label>
            <label>
              Nombre
              <input
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                placeholder="Martes y jueves de 17 a 19"
                minLength={3}
                maxLength={100}
                required
              />
              {mensajeCampo('nombre') && (
                <p className="turnos__campo-error">{mensajeCampo('nombre')}</p>
              )}
            </label>
            <button type="submit" className="grupos__buscar" disabled={guardando}>
              {guardando ? 'Creando…' : 'Crear turno'}
            </button>
          </form>
          <p className="turnos__ejemplo">Ejemplo: GX – Dia1 y Dia2 de xx a xxhs.</p>
          </>
        ) : (
          <p className="turnos__aviso">Solo el superadmin puede crear, editar y eliminar turnos.</p>
        )}

        {creado && <p className="turnos__exito" role="status">{creado}</p>}
        {error && <p className="grupos__error" role="alert">{error}</p>}

        {cargando ? (
          <p className="grupos__estado">Cargando turnos…</p>
        ) : errorCarga ? (
          <p className="grupos__error" role="alert">{errorCarga}</p>
        ) : turnos.length === 0 ? (
          <p className="grupos__estado">Todavía no hay turnos.</p>
        ) : (
          <div className="grupos__tabla-contenedor">
            <table className="grupos__tabla">
              <thead>
                <tr>
                  <th>Referencia</th><th>Nombre</th><th>Estudiantes</th>
                  <th><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {turnos.map((turno) => (
                  <tr key={turno.id}>
                    <td data-label="Referencia"><strong>{turno.referencia}</strong></td>
                    <td data-label="Nombre">{turno.nombre}</td>
                    <td data-label="Estudiantes">{turno.cantidadEstudiantes ?? 0}</td>
                    <td>
                      <div className="grupos__acciones">
                        {/* Todos los trabajadores: los integrantes actuales (el grupo del turno) */}
                        {turno.grupoId && (
                          <button
                            type="button"
                            className="grupos__editar"
                            onClick={() => navigate(`/administracion/grupos/${turno.grupoId}`, {
                              state: { volverA: '/administracion/turnos', textoVolver: 'Turnos' },
                            })}
                          >
                            Ver integrantes
                          </button>
                        )}
                        {puedeCrear && (
                          <>
                            <button
                              type="button"
                              className="grupos__editar"
                              onClick={() => navigate(`/administracion/turnos/${turno.id}/editar`)}
                            >
                              Editar
                            </button>
                            {/* Solo se puede eliminar un turno sin estudiantes */}
                            <button
                              type="button"
                              className="grupos__eliminar"
                              onClick={() => setTurnoAEliminar(turno)}
                              disabled={(turno.cantidadEstudiantes ?? 0) > 0}
                              title={(turno.cantidadEstudiantes ?? 0) > 0 ? 'Tiene estudiantes: cambialos de turno primero' : undefined}
                            >
                              Eliminar
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {turnoAEliminar && (
          <div className="grupos__modal-fondo" role="presentation">
            <section className="grupos__modal" role="dialog" aria-modal="true" aria-labelledby="eliminar-turno-titulo">
              <h2 id="eliminar-turno-titulo">Eliminar turno</h2>
              <p>
                ¿Querés eliminar el turno <strong>{turnoAEliminar.referencia} – {turnoAEliminar.nombre}</strong>?
              </p>
              <p>También se elimina su grupo de turno. No se puede deshacer desde la aplicación.</p>
              <div className="grupos__modal-acciones">
                <button type="button" className="grupos__cancelar" onClick={() => setTurnoAEliminar(null)} disabled={eliminando}>
                  Cancelar
                </button>
                <button type="button" className="grupos__eliminar" onClick={confirmarEliminacion} disabled={eliminando}>
                  {eliminando ? 'Eliminando…' : 'Eliminar turno'}
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </AdminLayout>
  );
}

export default AdministrarTurnos;
