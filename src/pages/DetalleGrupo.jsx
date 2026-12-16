import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { listarPersonasGrupo } from '../services/gruposService.js';
import { listarTodosLosUsuarios } from '../services/usuariosService.js';
import { ROLES, esTrabajador } from '../data/roles';
import { SIN_FILTROS, filtrarPersonas, hayFiltros } from '../utils/filtrarPersonas';
import { useAuth } from '../context/useAuth';
import { useTurnos } from '../hooks/useTurnos';
import AdminLayout from '../components/AdminLayout.jsx';
import FiltrosPersonas from '../components/FiltrosPersonas.jsx';
import TablaPersonas from '../components/TablaPersonas.jsx';
import './AdministrarUsuarios.css';
import './AdministrarGrupos.css';
import './GestionarGrupo.css';

const TODOS_LOS_ROLES = ROLES.map(([codigo]) => codigo);

// Detalle de un grupo: responsables e integrantes, paginados y con filtros por
// nombre, rol y turno.
function DetalleGrupo() {
  const { id } = useParams();
  // Si se llegó desde otra pantalla (por ejemplo, Turnos), se vuelve a esa.
  const { volverA = '/administracion/grupos', textoVolver = 'Grupos' } = useLocation().state ?? {};
  const { usuario } = useAuth();
  // El turno de cada persona sale del listado de usuarios, que un estudiante no puede ver.
  const conTurno = esTrabajador(usuario?.rol);
  const { turnos } = useTurnos();
  const [grupo, setGrupo] = useState(null);
  const [personas, setPersonas] = useState([]);
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelado = false;
    async function cargar() {
      try {
        const [datos, usuarios] = await Promise.all([
          listarPersonasGrupo(id),
          conTurno ? listarTodosLosUsuarios() : [],
        ]);
        if (cancelado) return;
        const turnosPorId = new Map(usuarios.map((u) => [u.id, u.turnos]));
        setGrupo(datos.grupo);
        setPersonas(datos.personas.map((persona) => ({ ...persona, turnos: turnosPorId.get(persona.id) ?? [] })));
      } catch (err) {
        if (!cancelado) {
          setError(
            err.response?.status === 404
              ? 'El grupo no existe o fue eliminado'
              : err.response?.status === 403
                ? 'No formás parte de este grupo'
                : 'No se pudo cargar el grupo',
          );
        }
      } finally {
        if (!cancelado) setCargando(false);
      }
    }
    cargar();
    return () => { cancelado = true; };
  }, [id, conTurno]);

  const resultados = filtrarPersonas(personas, filtros, turnos);

  return (
    <AdminLayout>
      <main className="grupos">
        <header className="grupos__encabezado">
          <div>
            <Link to={volverA} className="grupos__volver">← {textoVolver}</Link>
            <h1>
              {grupo?.nombre || 'Grupo'}
              {grupo?.tipo === 'turno' && <span className="grupos__tipo">Turno</span>}
            </h1>
            {grupo?.descripcion && <p>{grupo.descripcion}</p>}
          </div>
          {grupo?.puedeGestionar && (
            <Link className="grupos__crear" to={`/administracion/grupos/${grupo.id}/editar`}>
              Editar grupo
            </Link>
          )}
        </header>

        {cargando ? (
          <p className="grupos__estado">Cargando personas…</p>
        ) : error ? (
          <p className="grupos__error" role="alert">{error}</p>
        ) : personas.length === 0 ? (
          <p className="grupos__estado">Este grupo todavía no tiene personas.</p>
        ) : (
          <>
            <FiltrosPersonas
              valor={filtros}
              onChange={setFiltros}
              roles={TODOS_LOS_ROLES}
              turnos={conTurno ? turnos : undefined}
              // A un estudiante el backend no le manda los emails.
              placeholder={conTurno ? undefined : 'Nombre o apellido'}
            />
            <div className="gestion-grupo__conteo">
              <p role="status">
                {hayFiltros(filtros)
                  ? `${resultados.length} de ${personas.length} personas`
                  : `${personas.length} ${personas.length === 1 ? 'persona' : 'personas'}`}
              </p>
            </div>
            {resultados.length === 0 ? (
              <p className="grupos__estado">Ninguna persona del grupo coincide con los filtros. Probá quitando alguno.</p>
            ) : (
              <TablaPersonas
                key={JSON.stringify(filtros)} // al cambiar un filtro, vuelve a la primera página
                personas={resultados}
                conTurno={conTurno}
                encabezado="En el grupo"
                acciones={(persona) => (
                  <span className={persona.esResponsable ? 'grupos__responsable' : undefined}>
                    {persona.esResponsable ? 'Responsable' : 'Integrante'}
                  </span>
                )}
              />
            )}
          </>
        )}
      </main>
    </AdminLayout>
  );
}

export default DetalleGrupo;
