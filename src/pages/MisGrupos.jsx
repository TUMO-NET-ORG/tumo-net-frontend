import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listarMisGrupos } from '../services/gruposService.js';
import AdminLayout from '../components/AdminLayout.jsx';
import './AdministrarGrupos.css';

// Mis grupos: los grupos donde el usuario es responsable o integrante, para
// entrar a su feed o ver quiénes los forman. Es la sección de los trabajadores
// (los estudiantes ven sus grupos en "Grupos", que el backend ya les filtra).
function MisGrupos() {
  const navigate = useNavigate();
  const [grupos, setGrupos] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelado = false;
    listarMisGrupos()
      .then((datos) => {
        if (!cancelado) setGrupos(datos.grupos);
      })
      .catch(() => {
        if (!cancelado) setError('No se pudieron cargar tus grupos');
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => { cancelado = true; };
  }, []);

  // Son pocos grupos y vienen todos juntos: se filtran acá mismo.
  const texto = buscar.trim().toLowerCase();
  const resultados = texto
    ? grupos.filter((grupo) => grupo.nombre.toLowerCase().includes(texto))
    : grupos;

  return (
    <AdminLayout>
      <main className="grupos">
        <header className="grupos__encabezado">
          <div>
            <h1>Mis grupos</h1>
            <p>Los grupos de los que sos responsable o integrante.</p>
          </div>
        </header>

        {grupos.length > 0 && (
          <form className="grupos__filtros" onSubmit={(event) => event.preventDefault()}>
            <label>
              Buscar grupo
              <input
                type="search"
                value={buscar}
                onChange={(event) => setBuscar(event.target.value)}
                placeholder="Nombre del grupo"
              />
            </label>
          </form>
        )}

        {error && <p className="grupos__error" role="alert">{error}</p>}
        {cargando ? (
          <p className="grupos__estado">Cargando grupos…</p>
        ) : !error && grupos.length === 0 ? (
          <p className="grupos__estado">Todavía no sos responsable ni integrante de ningún grupo.</p>
        ) : !error && resultados.length === 0 ? (
          <p className="grupos__estado">No se encontraron grupos.</p>
        ) : resultados.length > 0 && (
          <div className="grupos__tabla-contenedor">
            <table className="grupos__tabla">
              <thead>
                <tr><th>Grupo</th><th>Descripción</th><th>Integrantes</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                {resultados.map((grupo) => (
                  <tr key={grupo.id}>
                    <td data-label="Grupo">
                      <strong>
                        {grupo.nombre}
                        {grupo.tipo === 'turno' && <span className="grupos__tipo">Turno</span>}
                      </strong>
                    </td>
                    <td data-label="Descripción">{grupo.descripcion || '—'}</td>
                    <td data-label="Integrantes">{grupo.cantidad_integrantes}</td>
                    <td>
                      <div className="grupos__acciones">
                        <button
                          type="button"
                          className="grupos__editar"
                          onClick={() => navigate(`/inicio/grupos/${grupo.id}`)}
                        >
                          Ver feed
                        </button>
                        <button
                          type="button"
                          className="grupos__editar"
                          onClick={() => navigate(`/administracion/grupos/${grupo.id}`, {
                            state: { volverA: '/mis-grupos', textoVolver: 'Mis grupos' },
                          })}
                        >
                          Ver detalle
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </AdminLayout>
  );
}

export default MisGrupos;
