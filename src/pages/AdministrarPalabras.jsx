import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { eliminarPalabra, importarPalabras, listarPalabras } from '../services/palabrasService.js';
import AdminLayout from '../components/AdminLayout.jsx';
import './AdministrarGrupos.css';

// CU04: listado de palabras inapropiadas, con búsqueda, edición y eliminación.
function AdministrarPalabras() {
  const navigate = useNavigate();
  const archivoRef = useRef(null);
  const [buscar, setBuscar] = useState('');
  const [buscarAplicada, setBuscarAplicada] = useState('');
  const [pagina, setPagina] = useState(1);
  const [palabras, setPalabras] = useState([]);
  const [paginacion, setPaginacion] = useState({ pagina: 1, totalPaginas: 0, total: 0 });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [borrando, setBorrando] = useState(null);
  const [archivo, setArchivo] = useState(null);
  const [importando, setImportando] = useState(false);
  const [palabraAEliminar, setPalabraAEliminar] = useState(null);
  const [revision, setRevision] = useState(0);

  // Busca mientras se escribe, esperando a que se deje de tipear un momento.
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
        const datos = await listarPalabras({
          pagina,
          limite: 20,
          ...(buscarAplicada ? { buscar: buscarAplicada } : {}),
        });
        if (!cancelado) {
          setPalabras(datos.palabras);
          setPaginacion(datos.paginacion);
        }
      } catch (err) {
        if (!cancelado) {
          setError(err.response?.status === 403
            ? 'No tenés permisos para gestionar las palabras inapropiadas'
            : 'No se pudo cargar la lista de palabras');
        }
      } finally {
        if (!cancelado) setCargando(false);
      }
    }
    cargar();
    return () => { cancelado = true; };
  }, [pagina, buscarAplicada, revision]);

  useEffect(() => {
    if (!aviso) return undefined;
    const espera = setTimeout(() => setAviso(''), 2500);
    return () => clearTimeout(espera);
  }, [aviso]);

  // Enter aplica la búsqueda en el momento
  function buscarPalabras(event) {
    event.preventDefault();
    const texto = buscar.trim();
    if (texto === buscarAplicada) return;
    setPagina(1);
    setBuscarAplicada(texto);
  }

  async function confirmarEliminacion() {
    const { id, palabra } = palabraAEliminar;
    setBorrando(id);
    setError('');
    try {
      await eliminarPalabra(id);
      setPalabraAEliminar(null);
      setAviso(`Se eliminó "${palabra}" de la lista`);
      // Si era la última de la página, volver a la anterior
      if (palabras.length === 1 && pagina > 1) setPagina((actual) => actual - 1);
      else setRevision((actual) => actual + 1);
    } catch (err) {
      setPalabraAEliminar(null);
      const yaNoExiste = err.response?.data?.error === 'PALABRA_NO_ENCONTRADA';
      // Otra persona la eliminó: se saca de la tabla para que deje de aparecer.
      if (yaNoExiste) setPalabras((actuales) => actuales.filter((actual) => actual.id !== id));
      setError(
        yaNoExiste
          ? 'La palabra no existe o ya fue eliminada'
          : err.response?.status === 403
            ? 'No tenés permisos para eliminar palabras'
            : 'No se pudo eliminar la palabra',
      );
    } finally {
      setBorrando(null);
    }
  }

  async function cargarArchivo(event) {
    event.preventDefault();
    setError('');
    setAviso('');
    if (!archivo) {
      setError('Seleccioná un archivo .xlsx para importar');
      return;
    }
    if (!archivo.name.toLowerCase().endsWith('.xlsx')) {
      setError('Solo se permiten archivos con extensión .xlsx');
      return;
    }

    setImportando(true);
    try {
      const resultado = await importarPalabras(archivo);
      setAviso(
        `Carga completada: ${resultado.agregadas} agregadas, ${resultado.existentes} ya existentes`,
      );
      setArchivo(null);
      if (archivoRef.current) archivoRef.current.value = '';
      setPagina(1);
      setBuscar('');
      setBuscarAplicada('');
      setRevision((actual) => actual + 1);
    } catch (err) {
      setError(
        err.response?.data?.mensaje
          || (err.response?.status === 403
            ? 'No tenés permisos para importar palabras'
            : 'No se pudo importar el archivo'),
      );
    } finally {
      setImportando(false);
    }
  }

  return (
    <AdminLayout>
      <main className="grupos">
        <header className="grupos__encabezado">
          <div>
            <h1>Palabras inapropiadas</h1>
            <p>El sistema no permite publicar textos que contengan estas palabras.</p>
          </div>
          <Link className="grupos__crear" to="/administracion/palabras/nueva">
            Agregar palabra
          </Link>
        </header>

        <form className="grupos__filtros palabras__importar" onSubmit={cargarArchivo}>
          <div className="palabras__selector">
            <input
              id="archivo-palabras"
              ref={archivoRef}
              type="file"
              accept=".xlsx"
              className="palabras__archivo-input"
              onChange={(event) => setArchivo(event.target.files?.[0] || null)}
            />
            <label className="palabras__archivo-boton" htmlFor="archivo-palabras">
              Seleccionar archivo
            </label>
            <span className="palabras__archivo-nombre">
              {archivo?.name || 'Ningún archivo seleccionado'}
            </span>
          </div>
          <button className="grupos__buscar palabras__importar-boton" type="submit" disabled={importando}>
            {importando ? 'Importando…' : 'Importar archivo'}
          </button>
          <small className="palabras__nota">
            Archivo .xlsx con una sola hoja, sin encabezado y una palabra por fila en la primera columna.
          </small>
        </form>

        <form className="grupos__filtros" onSubmit={buscarPalabras} role="search">
          <label>
            Buscar palabra
            <input
              type="search"
              value={buscar}
              onChange={(event) => setBuscar(event.target.value)}
              placeholder="Escribí una palabra"
              maxLength={100}
            />
          </label>
        </form>

        {aviso && <p className="grupos__estado" role="status">{aviso}</p>}
        {error && <p className="grupos__error" role="alert">{error}</p>}
        {cargando && palabras.length === 0 ? (
          <p className="grupos__estado">Cargando palabras…</p>
        ) : palabras.length === 0 ? (
          <p className="grupos__estado">
            {buscarAplicada ? 'No se encontraron palabras.' : 'Todavía no hay palabras en la lista.'}
          </p>
        ) : (
          <>
            <div className="grupos__tabla-contenedor">
              <table className="grupos__tabla">
                <thead>
                  <tr><th>Palabra</th><th>Agregada</th><th>Acciones</th></tr>
                </thead>
                <tbody>
                  {palabras.map((item) => (
                    <tr key={item.id}>
                      <td data-label="Palabra"><strong>{item.palabra}</strong></td>
                      <td data-label="Agregada">
                        {item.fecha_creacion
                          ? new Date(item.fecha_creacion).toLocaleDateString('es-UY')
                          : '—'}
                      </td>
                      <td>
                        <div className="grupos__acciones">
                          <button
                            type="button"
                            className="grupos__editar"
                            onClick={() => navigate(`/administracion/palabras/${item.id}/editar`)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="grupos__eliminar"
                            disabled={borrando === item.id}
                            onClick={() => setPalabraAEliminar(item)}
                          >
                            {borrando === item.id ? 'Eliminando…' : 'Eliminar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="grupos__paginacion">
              <span>Página {paginacion.pagina} de {paginacion.totalPaginas || 1} — {paginacion.total} palabras</span>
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

        {palabraAEliminar && (
          <div className="grupos__modal-fondo" role="presentation">
            <section className="grupos__modal" role="dialog" aria-modal="true" aria-labelledby="eliminar-palabra-titulo">
              <h2 id="eliminar-palabra-titulo">Confirmar eliminación</h2>
              <p>
                ¿Querés eliminar la palabra <strong>{palabraAEliminar.palabra}</strong> de la lista?
              </p>
              <p>El sistema dejará de detectarla en las publicaciones.</p>
              <div className="grupos__modal-acciones">
                <button
                  type="button"
                  className="grupos__cancelar"
                  onClick={() => setPalabraAEliminar(null)}
                  disabled={borrando === palabraAEliminar.id}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="grupos__eliminar"
                  onClick={confirmarEliminacion}
                  disabled={borrando === palabraAEliminar.id}
                >
                  {borrando === palabraAEliminar.id ? 'Eliminando…' : 'Eliminar palabra'}
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </AdminLayout>
  );
}

export default AdministrarPalabras;
