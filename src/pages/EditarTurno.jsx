import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import { useAuth } from '../context/useAuth';
import { editarTurno, obtenerTurno } from '../services/turnosService.js';
import { listarUsuariosDisponibles } from '../services/gruposService.js';
import { ROLES_GESTION_TURNOS, ROLES_RESPONSABLES_DE_TURNO, nombreRol } from '../data/roles';
import './AdministrarGrupos.css';
import './AdministrarTurnos.css';

// CU18: edición de un turno (solo superadmin): referencia, nombre y responsables
// extra de su grupo. Los tutores y líderes de taller son responsables automáticos.
function EditarTurno() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const puedeGestionar = ROLES_GESTION_TURNOS.includes(usuario?.rol);
  const [original, setOriginal] = useState(null);
  const [referencia, setReferencia] = useState('');
  const [nombre, setNombre] = useState('');
  const [automaticos, setAutomaticos] = useState([]);
  const [extras, setExtras] = useState([]);
  const [trabajadores, setTrabajadores] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!puedeGestionar) return undefined;
    let cancelado = false;
    Promise.all([obtenerTurno(id), listarUsuariosDisponibles()])
      .then(([{ turno }, { usuarios }]) => {
        if (cancelado) return;
        setOriginal(turno);
        setReferencia(turno.referencia);
        setNombre(turno.nombre);
        setAutomaticos(turno.responsables.filter((r) => r.automatico));
        setExtras(turno.responsables.filter((r) => !r.automatico).map((r) => r.id));
        // Pueden ser responsables extra los trabajadores que no son automáticos.
        setTrabajadores(usuarios.filter(
          (u) => u.rol !== 'estudiante' && !ROLES_RESPONSABLES_DE_TURNO.includes(u.rol),
        ));
      })
      .catch((err) => {
        if (!cancelado) {
          setError(err.response?.status === 404 ? 'El turno no existe o fue eliminado' : 'No se pudo cargar el turno');
        }
      })
      .finally(() => { if (!cancelado) setCargando(false); });
    return () => { cancelado = true; };
  }, [id, puedeGestionar]);

  function alternarExtra(usuarioId) {
    setExtras((actuales) => (actuales.includes(usuarioId)
      ? actuales.filter((idActual) => idActual !== usuarioId)
      : [...actuales, usuarioId]));
  }

  async function guardar(event) {
    event.preventDefault();
    setError('');
    setGuardando(true);
    try {
      await editarTurno(id, {
        referencia: referencia.trim(),
        nombre: nombre.trim(),
        responsables: extras,
      });
      navigate('/administracion/turnos', { replace: true });
    } catch (err) {
      const codigo = err.response?.data?.error;
      setError(
        codigo === 'DATOS_INVALIDOS'
          ? err.response.data.detalles?.map((d) => d.mensaje).join('. ') || 'Revisá los datos ingresados'
          : err.response?.data?.mensaje || 'No se pudo guardar el turno',
      );
    } finally {
      setGuardando(false);
    }
  }

  if (!puedeGestionar) {
    return (
      <AdminLayout>
        <main className="grupos">
          <p className="turnos__aviso">Solo el superadmin puede editar turnos.</p>
          <Link to="/administracion/turnos" className="grupos__volver">← Turnos</Link>
        </main>
      </AdminLayout>
    );
  }

  const texto = busqueda.trim().toLowerCase();
  const visibles = trabajadores.filter((u) => !texto
    || `${u.nombre} ${u.apellido} ${u.email}`.toLowerCase().includes(texto));

  return (
    <AdminLayout>
      <main className="grupos">
        <header className="grupos__encabezado">
          <div>
            <Link to="/administracion/turnos" className="grupos__volver">← Turnos</Link>
            <h1>Editar turno{original ? ` ${original.referencia}` : ''}</h1>
            <p>Al cambiar la referencia o el nombre también se renombra su grupo.</p>
          </div>
        </header>

        {cargando ? (
          <p className="grupos__estado">Cargando turno…</p>
        ) : !original ? (
          <p className="grupos__error" role="alert">{error}</p>
        ) : (
          <form className="grupos__formulario" onSubmit={guardar}>
            <label>
              Referencia *
              <input value={referencia} onChange={(e) => setReferencia(e.target.value)} maxLength={20} required />
            </label>
            <label>
              Nombre *
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} minLength={3} maxLength={100} required />
            </label>

            <section className="grupos__seleccion">
              <h2>Responsables del grupo</h2>
              <p className="grupos__nota">
                Los tutores y líderes de taller son responsables de todos los grupos de turno.
                Podés sumar otros trabajadores como responsables.
              </p>
              <ul className="grupos__seleccionados">
                {automaticos.length === 0
                  ? <li>No hay tutores ni líderes de taller.</li>
                  : automaticos.map((r) => (
                    <li key={r.id}>
                      {r.nombre} {r.apellido}
                      <small className="grupos__automatico">{nombreRol(r.rol)} · automático</small>
                    </li>
                  ))}
              </ul>

              <h3 className="turnos__subtitulo">Responsables extra</h3>
              <input
                type="search"
                className="grupos__busqueda-usuarios"
                placeholder="Buscar trabajador por nombre o email"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
              <div className="grupos__lista-usuarios">
                {visibles.length === 0
                  ? <p className="grupos__nota">No hay trabajadores para mostrar.</p>
                  : visibles.map((u) => (
                    <label key={u.id} className="grupos__usuario-opcion">
                      <input type="checkbox" checked={extras.includes(u.id)} onChange={() => alternarExtra(u.id)} />
                      <span>{u.nombre} {u.apellido}<small>{nombreRol(u.rol)} · {u.email}</small></span>
                    </label>
                  ))}
              </div>
            </section>

            {error && <p className="grupos__error" role="alert">{error}</p>}
            <button type="submit" className="auth__boton" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </form>
        )}
      </main>
    </AdminLayout>
  );
}

export default EditarTurno;
