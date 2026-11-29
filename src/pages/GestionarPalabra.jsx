import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import { crearPalabra, editarPalabra, obtenerPalabra } from '../services/palabrasService.js';
import './AdministrarGrupos.css';

// CU04: agregar o editar una palabra inapropiada.
function GestionarPalabra() {
  const { id } = useParams();
  const editar = Boolean(id);
  const navigate = useNavigate();
  const [palabra, setPalabra] = useState('');
  const [cargando, setCargando] = useState(editar);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  // Si no se pudo cargar la palabra a editar, no se muestra el formulario.
  const [errorCarga, setErrorCarga] = useState('');

  useEffect(() => {
    if (!editar) return undefined;
    let cancelado = false;
    async function cargar() {
      try {
        const datos = await obtenerPalabra(id);
        if (!cancelado) setPalabra(datos.palabra.palabra);
      } catch (err) {
        if (!cancelado) {
          setErrorCarga([400, 404].includes(err.response?.status)
            ? 'La palabra no existe o fue eliminada'
            : 'No se pudo cargar la palabra');
        }
      } finally {
        if (!cancelado) setCargando(false);
      }
    }
    cargar();
    return () => { cancelado = true; };
  }, [editar, id]);

  async function guardar(event) {
    event.preventDefault();
    const texto = palabra.trim();
    if (!texto) {
      setError('La palabra no puede estar vacía');
      return;
    }

    setGuardando(true);
    setError('');
    try {
      if (editar) await editarPalabra(id, texto);
      else await crearPalabra(texto);
      navigate('/administracion/palabras', { replace: true });
    } catch (err) {
      const codigo = err.response?.data?.error;
      setError(
        codigo === 'PALABRA_YA_EXISTE'
          ? 'Esa palabra ya está en la lista'
          : codigo === 'PALABRA_NO_ENCONTRADA'
            ? 'La palabra no existe o fue eliminada'
            : err.response?.status === 403
              ? 'No tenés permisos para gestionar las palabras inapropiadas'
              : err.response?.data?.detalles?.[0]?.mensaje
                || err.response?.data?.mensaje
                || 'No se pudo guardar la palabra',
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <AdminLayout formulario amplio>
      <header className="auth__encabezado">
        <h1 className="auth__titulo">{editar ? 'Editar palabra' : 'Agregar palabra'}</h1>
        <p className="auth__subtitulo">
          El sistema no permitirá publicar textos que la contengan.
        </p>
      </header>
      {cargando ? (
        <p className="auth__subtitulo">Cargando…</p>
      ) : errorCarga ? (
        <p className="grupos__error" role="alert">{errorCarga}</p>
      ) : (
        <form className="grupos__formulario" onSubmit={guardar} noValidate>
          <label>
            Palabra *
            <input
              value={palabra}
              onChange={(event) => setPalabra(event.target.value)}
              maxLength={100}
              required
              autoFocus
            />
          </label>
          {error && <p className="grupos__error" role="alert">{error}</p>}
          <button type="submit" className="auth__boton" disabled={guardando}>
            {guardando ? 'Guardando…' : editar ? 'Guardar cambios' : 'Agregar palabra'}
          </button>
        </form>
      )}
      <Link to="/administracion/palabras" className="auth__volver">Volver a la lista</Link>
    </AdminLayout>
  );
}

export default GestionarPalabra;
