import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { listarPersonasGrupo } from '../services/gruposService.js';
import { nombreRol } from '../data/roles';
import AdminLayout from '../components/AdminLayout.jsx';
import './AdministrarGrupos.css';

const LIMITE = 20;
const ESPERA_BUSQUEDA_MS = 300;

// Detalle de un grupo: responsables e integrantes, paginados y con buscador por
// nombre (un grupo puede tener muchas personas, por ejemplo un grupo de turno).
function DetalleGrupo() {
  const { id } = useParams();
  const [grupo, setGrupo] = useState(null);
  const [personas, setPersonas] = useState([]);
  const [paginacion, setPaginacion] = useState({ pagina: 1, totalPaginas: 0, total: 0 });
  const [pagina, setPagina] = useState(1);
  const [buscar, setBuscar] = useState('');
  const [buscarAplicada, setBuscarAplicada] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Busca mientras se escribe, esperando a que se deje de tipear un momento.
  useEffect(() => {
    const espera = setTimeout(() => {
      const texto = buscar.trim();
      if (texto === buscarAplicada) return;
      setPagina(1);
      setBuscarAplicada(texto);
    }, ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(espera);
  }, [buscar, buscarAplicada]);

  useEffect(() => {
    let cancelado = false;
    async function cargar() {
      setCargando(true);
      setError('');
      try {
        const datos = await listarPersonasGrupo(id, {
          pagina,
          limite: LIMITE,
          ...(buscarAplicada ? { buscar: buscarAplicada } : {}),
        });
        if (!cancelado) {
          setGrupo(datos.grupo);
          setPersonas(datos.personas);
          setPaginacion(datos.paginacion);
        }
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
  }, [id, pagina, buscarAplicada]);

  return (
    <AdminLayout>
      <main className="grupos">
        <header className="grupos__encabezado">
          <div>
            <Link to="/administracion/grupos" className="grupos__volver">← Grupos</Link>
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

        <form className="grupos__filtros" onSubmit={(event) => event.preventDefault()}>
          <label>
            Buscar persona
            <input
              type="search"
              value={buscar}
              onChange={(event) => setBuscar(event.target.value)}
              placeholder="Nombre o apellido"
            />
          </label>
        </form>

        {error && <p className="grupos__error" role="alert">{error}</p>}

        {/* Mientras se busca se deja la tabla anterior, así no parpadea en cada tecla */}
        {cargando && personas.length === 0 ? (
          <p className="grupos__estado">Cargando personas…</p>
        ) : error ? null : personas.length === 0 ? (
          <p className="grupos__estado">
            {buscarAplicada ? 'No hay personas que coincidan con la búsqueda.' : 'Este grupo todavía no tiene personas.'}
          </p>
        ) : (
          <>
            <div className="grupos__tabla-contenedor">
              <table className="grupos__tabla">
                <thead>
                  <tr><th>Persona</th><th>Rol</th><th>En el grupo</th></tr>
                </thead>
                <tbody>
                  {personas.map((persona) => (
                    <tr key={persona.id}>
                      <td data-label="Persona">
                        <strong>{persona.nombre} {persona.apellido}</strong>
                        {persona.email && <small className="grupos__email">{persona.email}</small>}
                      </td>
                      <td data-label="Rol">{nombreRol(persona.rol)}</td>
                      <td data-label="En el grupo">
                        <span className={persona.esResponsable ? 'grupos__responsable' : undefined}>
                          {persona.esResponsable ? 'Responsable' : 'Integrante'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="grupos__paginacion">
              <span>Página {paginacion.pagina} de {paginacion.totalPaginas || 1} — {paginacion.total} personas</span>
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
      </main>
    </AdminLayout>
  );
}

export default DetalleGrupo;
