import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import BuscadorPersonas from '../components/BuscadorPersonas.jsx';
import TablaPersonas from '../components/TablaPersonas.jsx';
import { useAuth } from '../context/useAuth';
import { useTurnos } from '../hooks/useTurnos';
import {
  crearGrupo,
  editarGrupo,
  editarResponsablesGrupo,
  obtenerGrupo,
} from '../services/gruposService.js';
import { listarTodosLosUsuarios } from '../services/usuariosService.js';
import { ROLES, ROLES_RESPONSABLES_DE_TURNO, ROLES_TRABAJADORES, esTrabajador } from '../data/roles';
import './AdministrarUsuarios.css';
import './AdministrarGrupos.css';
import './GestionarGrupo.css';

const TODOS_LOS_ROLES = ROLES.map(([codigo]) => codigo);

// Crear y editar grupo. Nada se guarda hasta "Guardar cambios" / "Crear grupo".
function GestionarGrupo() {
  const { id } = useParams();
  const editar = Boolean(id);
  const navigate = useNavigate();
  const { usuario: usuarioAutenticado } = useAuth();
  const { turnos } = useTurnos();
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  // Al crear, quien crea el grupo queda como responsable por defecto (se puede quitar).
  const [responsables, setResponsables] = useState(
    () => (editar || !usuarioAutenticado ? [] : [Number(usuarioAutenticado.id)]),
  );
  const [integrantes, setIntegrantes] = useState([]);
  const [usuarios, setUsuarios] = useState([]); // activos: los que se pueden agregar
  // Personas que ya estaban en el grupo: pueden no estar activas, y entonces no
  // vienen entre los usuarios.
  const [personasDelGrupo, setPersonasDelGrupo] = useState([]);
  // CU18: en un grupo de turno los integrantes son los estudiantes del turno y los
  // tutores y líderes de taller son responsables automáticos (todo se sincroniza
  // solo). Solo se pueden sumar o quitar responsables extra.
  const [esDeTurno, setEsDeTurno] = useState(false);
  const [buscadorAbierto, setBuscadorAbierto] = useState(null); // 'responsables' | 'integrantes'
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelado = false;
    async function cargar() {
      try {
        const [activos, detalle] = await Promise.all([
          listarTodosLosUsuarios({ estado: 'activo' }),
          editar ? obtenerGrupo(id) : Promise.resolve(null),
        ]);
        if (cancelado) return;
        setUsuarios(activos);
        if (detalle) {
          const { grupo } = detalle;
          setNombre(grupo.nombre);
          setDescripcion(grupo.descripcion || '');
          setResponsables(grupo.responsables.map((persona) => persona.id));
          setIntegrantes(grupo.integrantes.map((persona) => persona.id));
          setPersonasDelGrupo([...grupo.responsables, ...grupo.integrantes]);
          setEsDeTurno(grupo.tipo === 'turno');
        }
      } catch (err) {
        if (!cancelado) {
          setErrorCarga(err.response?.status === 403
            ? 'No tenés permisos para gestionar este grupo'
            : err.response?.status === 404
              ? 'El grupo no existe o fue eliminado'
              : 'No se pudo cargar la información del grupo');
        }
      } finally {
        if (!cancelado) setCargando(false);
      }
    }
    cargar();
    return () => { cancelado = true; };
  }, [editar, id]);

  const personas = new Map(
    [usuarioAutenticado, ...personasDelGrupo, ...usuarios]
      .filter(Boolean)
      .map((persona) => [Number(persona.id), persona]),
  );
  const buscarPersonas = (ids) => ids.map((personaId) => personas.get(personaId)).filter(Boolean);
  const idsEnGrupo = [...responsables, ...integrantes];

  const esAutomatico = (persona) => esDeTurno && ROLES_RESPONSABLES_DE_TURNO.includes(persona.rol);
  // En un grupo de turno, los tutores y líderes ya son responsables automáticos.
  const rolesResponsables = esDeTurno
    ? ROLES_TRABAJADORES.filter((rol) => !ROLES_RESPONSABLES_DE_TURNO.includes(rol))
    : ROLES_TRABAJADORES;

  function alternarBuscador(seccion) {
    setBuscadorAbierto((actual) => (actual === seccion ? null : seccion));
  }

  // Los agregados van primero en la lista, para que se vean.
  function agregarResponsables(ids) {
    setResponsables((actuales) => [...ids, ...actuales]);
  }

  function agregarIntegrantes(ids) {
    setIntegrantes((actuales) => [...ids, ...actuales]);
  }

  function quitar(personaId) {
    setResponsables((actuales) => actuales.filter((actual) => actual !== personaId));
    setIntegrantes((actuales) => actuales.filter((actual) => actual !== personaId));
  }

  function hacerResponsable(personaId) {
    quitar(personaId);
    agregarResponsables([personaId]);
  }

  async function guardar(event) {
    event.preventDefault();
    setError('');
    if (responsables.length === 0) {
      setError('El grupo necesita al menos un responsable');
      return;
    }

    setGuardando(true);
    try {
      const datos = { nombre, descripcion, responsables, integrantes };
      if (esDeTurno) await editarResponsablesGrupo(id, responsables);
      else if (editar) await editarGrupo(id, datos);
      else await crearGrupo(datos);
      navigate('/administracion/grupos', { replace: true });
    } catch (err) {
      const codigo = err.response?.data?.error;
      setError(
        codigo === 'GRUPO_YA_EXISTE'
          ? 'Ya existe un grupo con ese nombre'
          : err.response?.data?.mensaje || 'No se pudo guardar el grupo',
      );
    } finally {
      setGuardando(false);
    }
  }

  function botonQuitar(persona) {
    return (
      <button
        type="button"
        className="grupos__eliminar"
        onClick={() => quitar(persona.id)}
        aria-label={`Quitar a ${persona.nombre} ${persona.apellido} del grupo`}
      >
        Quitar
      </button>
    );
  }

  function botonBuscador(seccion) {
    const abierto = buscadorAbierto === seccion;
    return (
      <button
        type="button"
        className={abierto ? 'grupos__editar' : 'grupos__crear'}
        onClick={() => alternarBuscador(seccion)}
        aria-expanded={abierto}
        aria-controls={`buscador-${seccion}`}
        aria-label={abierto ? `Cerrar buscador de ${seccion}` : `Agregar ${seccion}`}
      >
        {abierto ? 'Cerrar' : '+ Agregar'}
      </button>
    );
  }

  return (
    <AdminLayout>
      <main className="grupos">
        <header className="grupos__encabezado">
          <div>
            <Link to="/administracion/grupos" className="grupos__volver">← Grupos</Link>
            <h1>
              {editar ? 'Editar grupo' : 'Crear grupo'}
              {esDeTurno && <span className="grupos__tipo">Turno</span>}
            </h1>
            <p>
              {esDeTurno
                ? 'El nombre y los integrantes salen del turno. Solo podés agregar o quitar responsables extra.'
                : 'Los cambios se aplican recién al guardar.'}
            </p>
          </div>
        </header>

        {cargando ? (
          <p className="grupos__estado">Cargando grupo…</p>
        ) : errorCarga ? (
          <p className="grupos__error" role="alert">{errorCarga}</p>
        ) : (
          <form className="grupos__formulario" onSubmit={guardar}>
            <section className="grupos__seleccion gestion-grupo__datos">
              <h2>Datos</h2>
              <label>
                Nombre *
                <input value={nombre} onChange={(event) => setNombre(event.target.value)} minLength={3} maxLength={esDeTurno ? 150 : 100} required disabled={esDeTurno} />
              </label>
              <label>
                Descripción
                <textarea value={descripcion} onChange={(event) => setDescripcion(event.target.value)} maxLength={500} rows={3} disabled={esDeTurno} />
              </label>
            </section>

            <section className="grupos__seleccion">
              <div className="gestion-grupo__titulo">
                <h2>Responsables ({responsables.length})</h2>
                {botonBuscador('responsables')}
              </div>
              {esDeTurno && (
                <p className="grupos__nota">Los tutores y líderes de taller son responsables automáticos de todos los grupos de turno.</p>
              )}
              {buscadorAbierto === 'responsables' && (
                <>
                  <BuscadorPersonas
                    id="buscador-responsables"
                    candidatos={usuarios.filter((usuario) => rolesResponsables.includes(usuario.rol))}
                    idsEnGrupo={idsEnGrupo}
                    roles={rolesResponsables}
                    onAgregar={agregarResponsables}
                  />
                  <h3 className="gestion-grupo__subtitulo">En el grupo</h3>
                </>
              )}
              {responsables.length === 0 ? (
                <p className="grupos__estado">Agregá al menos un responsable.</p>
              ) : (
                <TablaPersonas
                  personas={buscarPersonas(responsables)}
                  acciones={(persona) => (esAutomatico(persona)
                    ? <span className="grupos__automatico">automático</span>
                    : botonQuitar(persona))}
                />
              )}
            </section>

            <section className="grupos__seleccion">
              <div className="gestion-grupo__titulo">
                <h2>Integrantes ({integrantes.length})</h2>
                {!esDeTurno && botonBuscador('integrantes')}
              </div>
              {esDeTurno && (
                <p className="grupos__nota">Son los estudiantes del turno: entran y salen solos al asignarles o cambiarles el turno.</p>
              )}
              {buscadorAbierto === 'integrantes' && (
                <>
                  <BuscadorPersonas
                    id="buscador-integrantes"
                    candidatos={usuarios}
                    idsEnGrupo={idsEnGrupo}
                    roles={TODOS_LOS_ROLES}
                    turnos={turnos}
                    onAgregar={agregarIntegrantes}
                  />
                  <h3 className="gestion-grupo__subtitulo">En el grupo</h3>
                </>
              )}
              {integrantes.length === 0 ? (
                <p className="grupos__estado">
                  {esDeTurno ? 'Todavía no hay estudiantes en este turno.' : 'Todavía no hay integrantes.'}
                </p>
              ) : (
                <TablaPersonas
                  personas={buscarPersonas(integrantes)}
                  acciones={(persona) => !esDeTurno && (
                    <>
                      {esTrabajador(persona.rol) && (
                        <button
                          type="button"
                          className="grupos__editar"
                          onClick={() => hacerResponsable(persona.id)}
                          aria-label={`Hacer responsable a ${persona.nombre} ${persona.apellido}`}
                        >
                          Hacer responsable
                        </button>
                      )}
                      {botonQuitar(persona)}
                    </>
                  )}
                />
              )}
            </section>

            {error && <p className="grupos__error" role="alert">{error}</p>}
            <div className="gestion-grupo__guardar">
              <button type="submit" className="grupos__buscar" disabled={guardando}>
                {guardando ? 'Guardando…' : editar ? 'Guardar cambios' : 'Crear grupo'}
              </button>
              <Link to="/administracion/grupos" className="grupos__volver">Cancelar</Link>
            </div>
          </form>
        )}
      </main>
    </AdminLayout>
  );
}

export default GestionarGrupo;
