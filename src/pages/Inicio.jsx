import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import Icono from '../components/Icono.jsx';
import { COMUNICADO_DESTACADO } from '../data/feedEjemplo';
import {
  crearPublicacion,
  borrarPermanentementePublicacion,
  darDeBajaPublicacion,
  editarPublicacion,
  listarDisciplinasPublicacion,
  listarComentariosPublicacion,
  listarPublicaciones,
  crearComentarioPublicacion,
  reaccionarPublicacion,
  reaccionarComentarioPublicacion,
  editarComentarioPublicacion,
  darDeBajaComentarioPublicacion,
  borrarComentarioPermanentementePublicacion,
  obtenerImagenPublicacion,
} from '../services/publicacionesService';
import { listarMisGrupos } from '../services/gruposService';
import { esAdministrador, esTrabajador } from '../data/roles';
import { obtenerReaccion, REACCIONES } from '../data/reacciones';
import { verificarTexto } from '../services/palabrasService.js';
import './Inicio.css';

const NOMBRES_ROL = {
  superadmin: 'Superadmin',
  administrador: 'Administrador',
  staff: 'Staff',
  tutor: 'Tutor',
  lider_taller: 'Líder de taller',
  estudiante: 'Estudiante',
};

const COLORES_DISCIPLINA = {
  programacion: { fondo: '#e7f0fa', texto: '#2f5f99' },
  animacion: { fondo: '#fde9e2', texto: '#a8371a' },
  robotica: { fondo: '#e0f4f6', texto: '#0b6f7a' },
};

function obtenerEstiloDisciplina(codigo) {
  return COLORES_DISCIPLINA[codigo] || { fondo: '#ebebed', texto: '#62666d' };
}

function iniciales(nombre) {
  return nombre
    .split(' ')
    .filter(Boolean)
    .map((parte) => parte[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function formatearFecha(fecha) {
  const diferencia = Date.now() - new Date(fecha).getTime();
  const minutos = Math.max(1, Math.floor(diferencia / 60000));
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias < 30) return `hace ${dias} ${dias === 1 ? 'día' : 'días'}`;
  return new Date(fecha).toLocaleDateString('es-UY');
}

function Etiqueta({ codigo, nombre }) {
  const estilo = obtenerEstiloDisciplina(codigo);
  return (
    <span className="feed__etiqueta" style={{ background: estilo.fondo, color: estilo.texto }}>
      {nombre}
    </span>
  );
}

function ImagenPublicacion({ url, alt, className, style }) {
  const [imagenCargada, setImagenCargada] = useState({ url: null, src: '', error: false });

  useEffect(() => {
    let cancelado = false;
    let urlTemporal;

    obtenerImagenPublicacion(url)
      .then(({ data }) => {
        urlTemporal = URL.createObjectURL(data);
        if (cancelado) {
          URL.revokeObjectURL(urlTemporal);
        } else {
          setImagenCargada({ url, src: urlTemporal, error: false });
        }
      })
      .catch(() => {
        if (!cancelado) setImagenCargada({ url, src: '', error: true });
      });

    return () => {
      cancelado = true;
      if (urlTemporal) URL.revokeObjectURL(urlTemporal);
    };
  }, [url]);

  const imagenActual = imagenCargada.url === url ? imagenCargada : null;
  if (imagenActual?.error) {
    return <span role="img" aria-label="Imagen no disponible">Imagen no disponible</span>;
  }
  if (!imagenActual?.src) return <span aria-live="polite">Cargando imagen…</span>;
  return <img className={className} src={imagenActual.src} alt={alt} style={style} />;
}

function Comunicado({ className = '' }) {
  return (
    <section className={`feed__comunicado ${className}`} aria-label="Comunicado destacado">
      <Icono nombre="megafono" />
      <div>
        <p className="feed__comunicado-titulo">{COMUNICADO_DESTACADO.titulo}</p>
        <p className="feed__comunicado-texto">{COMUNICADO_DESTACADO.texto}</p>
        <p className="feed__hace">{COMUNICADO_DESTACADO.autor}</p>
      </div>
    </section>
  );
}

function ComentarioFeed({
  comentario,
  usuarioId,
  puedeEliminarPermanentemente,
  onReaccionar,
  onEditar,
  onEliminar,
  onBorrarPermanentemente,
}) {
  const [selectorAbierto, setSelectorAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [editando, setEditando] = useState(false);
  const [textoEditado, setTextoEditado] = useState(comentario.texto);
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [confirmacionBorrado, setConfirmacionBorrado] = useState(false);
  const [borrandoPermanentemente, setBorrandoPermanentemente] = useState(false);
  const [errorBorrado, setErrorBorrado] = useState('');
  const menuRef = useRef(null);
  const selectorRef = useRef(null);
  const autor = `${comentario.autor_nombre} ${comentario.autor_apellido}`.trim();
  const comentarioActivo = Number(comentario.activo) === 1;
  const esPropio = Number(comentario.usuario_id) === Number(usuarioId);
  const puedeEditar = esPropio && Boolean(comentario.puede_editar);
  const reaccionActiva = comentario.mi_reaccion
    ? obtenerReaccion(comentario.mi_reaccion)
    : null;
  const reacciones = comentario.reacciones || {};
  const totalReacciones = Object.values(reacciones).reduce(
    (total, cantidad) => total + Number(cantidad || 0),
    0,
  );

  useEffect(() => {
    if (!selectorAbierto) return undefined;
    const alHacerClickAfuera = (event) => {
      if (!selectorRef.current?.contains(event.target)) setSelectorAbierto(false);
    };
    const alPresionarEscape = (event) => {
      if (event.key === 'Escape') setSelectorAbierto(false);
    };
    document.addEventListener('pointerdown', alHacerClickAfuera);
    document.addEventListener('keydown', alPresionarEscape);
    return () => {
      document.removeEventListener('pointerdown', alHacerClickAfuera);
      document.removeEventListener('keydown', alPresionarEscape);
    };
  }, [selectorAbierto]);

  useEffect(() => {
    if (!menuAbierto) return undefined;
    const alHacerClickAfuera = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuAbierto(false);
    };
    const alPresionarEscape = (event) => {
      if (event.key === 'Escape') setMenuAbierto(false);
    };
    document.addEventListener('pointerdown', alHacerClickAfuera);
    document.addEventListener('keydown', alPresionarEscape);
    return () => {
      document.removeEventListener('pointerdown', alHacerClickAfuera);
      document.removeEventListener('keydown', alPresionarEscape);
    };
  }, [menuAbierto]);

  async function guardarEdicion(event) {
    event.preventDefault();
    const texto = textoEditado.trim();
    if (!texto || guardandoEdicion) return;
    setGuardandoEdicion(true);
    setError('');
    try {
      await onEditar(comentario.id, texto);
      setEditando(false);
    } catch (errorEdicion) {
      setError(errorEdicion.response?.data?.mensaje || 'No se pudo editar el comentario');
    } finally {
      setGuardandoEdicion(false);
    }
  }

  async function eliminarComentario() {
    setError('');
    try {
      await onEliminar(comentario.id);
    } catch (errorEliminacion) {
      setError(errorEliminacion.response?.data?.mensaje || 'No se pudo eliminar el comentario');
    }
  }

  async function borrarComentarioPermanentemente() {
    if (borrandoPermanentemente) return;
    setErrorBorrado('');
    setBorrandoPermanentemente(true);
    try {
      await onBorrarPermanentemente(comentario.id);
      setConfirmacionBorrado(false);
    } catch (errorEliminacion) {
      setErrorBorrado(
        errorEliminacion.response?.data?.mensaje || 'No se pudo borrar el comentario',
      );
    } finally {
      setBorrandoPermanentemente(false);
    }
  }

  return (
    <li className="feed__comentario">
      <div className="feed__avatar feed__avatar--chico" aria-hidden="true">
        {iniciales(autor)}
      </div>
      <div className="feed__comentario-cuerpo">
        <div className="feed__comentario-cabecera">
          <div className="feed__comentario-identidad">
            <div className="feed__comentario-nombre">
              <strong>{autor}</strong>
              {!comentarioActivo && (
                <span className="feed__comentario-borrado">Borrado lógicamente</span>
              )}
              <span className="feed__comentario-fecha">
                {formatearFecha(comentario.fecha_creacion)}
                {comentario.fecha_edicion && ' · editado'}
                {!comentarioActivo && comentario.fecha_eliminacion
                  && ` · eliminado ${formatearFecha(comentario.fecha_eliminacion)}`}
              </span>
            </div>
          </div>
          {(esPropio || puedeEliminarPermanentemente) && (
            <div className="feed__comentario-opciones" ref={menuRef}>
              <button
                type="button"
                className="feed__opciones-boton"
                aria-label="Opciones del comentario"
                aria-expanded={menuAbierto}
                onClick={() => setMenuAbierto((abierto) => !abierto)}
              >
                <Icono nombre="opciones" tamano={20} />
              </button>
              {menuAbierto && (
                <div className="feed__opciones-menu" role="menu">
                  {puedeEditar && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setTextoEditado(comentario.texto);
                        setEditando(true);
                        setMenuAbierto(false);
                      }}
                    >
                      Editar comentario
                    </button>
                  )}
                  {esPropio && !puedeEliminarPermanentemente && (
                    <button
                      type="button"
                      className="feed__opciones-eliminar"
                      role="menuitem"
                      onClick={() => {
                        setMenuAbierto(false);
                        eliminarComentario();
                      }}
                    >
                      Eliminar comentario
                    </button>
                  )}
                  {puedeEliminarPermanentemente && (
                    <button
                      type="button"
                      className="feed__opciones-eliminar"
                      role="menuitem"
                      onClick={() => {
                        setMenuAbierto(false);
                        setErrorBorrado('');
                        setConfirmacionBorrado(true);
                      }}
                    >
                      Borrar permanentemente
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        {editando ? (
          <form className="feed__comentario-edicion" onSubmit={guardarEdicion}>
            <textarea
              className="feed__comentario-input"
              aria-label="Editar comentario"
              value={textoEditado}
              onChange={(event) => setTextoEditado(event.target.value)}
              maxLength={2000}
              rows={2}
              autoFocus
            />
            <div className="feed__comentario-edicion-acciones">
              <button
                type="button"
                className="feed__comentario-cancelar"
                onClick={() => {
                  setTextoEditado(comentario.texto);
                  setEditando(false);
                  setError('');
                }}
                disabled={guardandoEdicion}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="feed__comentario-enviar"
                disabled={!textoEditado.trim() || guardandoEdicion}
              >
                {guardandoEdicion ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </form>
        ) : (
          <p className="feed__comentario-texto">{comentario.texto}</p>
        )}
        {!editando && comentarioActivo && (
          <div className="feed__reaccion-contenedor feed__reaccion-comentario" ref={selectorRef}>
            <button
              type="button"
              className={`feed__accion ${reaccionActiva ? 'feed__accion--activa' : ''}`}
              onClick={() => setSelectorAbierto((abierto) => !abierto)}
              aria-label={reaccionActiva ? `Reaccionaste: ${reaccionActiva.nombre}` : 'Reaccionar al comentario'}
              aria-expanded={selectorAbierto}
            >
              <img
                className="feed__reaccion-icono"
                src={reaccionActiva?.imagen || obtenerReaccion('recomendar').imagen}
                alt=""
              />
              {reaccionActiva?.nombre || 'Reaccionar'}
              {totalReacciones > 0 && (
                <span className="feed__reaccion-total">{totalReacciones}</span>
              )}
            </button>
            {selectorAbierto && (
              <div className="feed__reaccion-selector" role="group" aria-label="Elegí una reacción">
                {REACCIONES.map((reaccion) => (
                  <button
                    className={`feed__reaccion-opcion ${comentario.mi_reaccion === reaccion.tipo ? 'feed__reaccion-opcion--activa' : ''}`}
                    key={reaccion.tipo}
                    type="button"
                    disabled={guardando}
                    aria-pressed={comentario.mi_reaccion === reaccion.tipo}
                    onClick={async () => {
                      setError('');
                      setGuardando(true);
                      try {
                        await onReaccionar(comentario.id, reaccion.tipo);
                        setSelectorAbierto(false);
                      } catch (errorReaccion) {
                        setError(
                          errorReaccion.response?.data?.mensaje || 'No se pudo guardar la reacción',
                        );
                      } finally {
                        setGuardando(false);
                      }
                    }}
                  >
                    <img src={reaccion.imagen} alt="" />
                    <span>{reaccion.nombre}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {error && <p className="feed__comentario-error" role="alert">{error}</p>}
      </div>
      {confirmacionBorrado && (
        <div
          className="publicacion__confirmacion-fondo"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !borrandoPermanentemente) {
              setConfirmacionBorrado(false);
              setErrorBorrado('');
            }
          }}
        >
          <section
            className="publicacion__confirmacion"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`confirmar-comentario-titulo-${comentario.id}`}
            aria-describedby={`confirmar-comentario-descripcion-${comentario.id}`}
          >
            <h2 id={`confirmar-comentario-titulo-${comentario.id}`}>
              Borrar comentario permanentemente
            </h2>
            <p id={`confirmar-comentario-descripcion-${comentario.id}`}>
              Esta acción es irreversible. El comentario se eliminará de forma definitiva.
            </p>
            {errorBorrado && <p className="publicacion__error" role="alert">{errorBorrado}</p>}
            <div className="publicacion__confirmacion-acciones">
              <button
                type="button"
                className="publicacion__cancelar"
                disabled={borrandoPermanentemente}
                onClick={() => {
                  setConfirmacionBorrado(false);
                  setErrorBorrado('');
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="publicacion__confirmar publicacion__confirmar--peligro"
                disabled={borrandoPermanentemente}
                onClick={borrarComentarioPermanentemente}
              >
                {borrandoPermanentemente ? 'Eliminando…' : 'Borrar permanentemente'}
              </button>
            </div>
          </section>
        </div>
      )}
    </li>
  );
}

function Publicacion({
  publicacion,
  usuarioId,
  miReaccion,
  reacciones,
  reaccionando,
  onReaccionar,
  onComentarioCreado,
  onComentarioEliminado,
  onAbrirImagen,
  onEditar,
  onSolicitarBaja,
  onBorrarPermanentemente,
  onDenunciar,
  puedeEliminarPermanentemente,
}) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [selectorReaccionesAbierto, setSelectorReaccionesAbierto] = useState(false);
  const [errorReaccion, setErrorReaccion] = useState('');
  const [guardandoReaccion, setGuardandoReaccion] = useState(false);
  const [comentariosAbiertos, setComentariosAbiertos] = useState(false);
  const [comentariosCargados, setComentariosCargados] = useState(false);
  const [comentariosPublicacion, setComentariosPublicacion] = useState([]);
  const [cargandoComentarios, setCargandoComentarios] = useState(false);
  const [errorComentarios, setErrorComentarios] = useState('');
  const [textoComentario, setTextoComentario] = useState('');
  const [guardandoComentario, setGuardandoComentario] = useState(false);
  const [verificacionComentario, setVerificacionComentario] = useState({
    texto: '',
    palabras: [],
  });
  const comentarioBloqueado = verificacionComentario.palabras.length > 0
    && verificacionComentario.texto === textoComentario.trim();
  const menuRef = useRef(null);
  const reaccionesRef = useRef(null);
  const esPropia = Number(publicacion.usuario_id) === Number(usuarioId);
  const color = obtenerEstiloDisciplina(publicacion.disciplina).texto;
  const reaccionActiva = miReaccion ? obtenerReaccion(miReaccion) : null;
  const totalReacciones = Object.values(reacciones || {}).reduce(
    (total, cantidad) => total + Number(cantidad || 0),
    0,
  );
  const comentarios = publicacion.comentarios || 0;

  useEffect(() => {
    const texto = textoComentario.trim();
    if (!texto) return undefined;

    let cancelado = false;
    const espera = setTimeout(async () => {
      try {
        const palabras = await verificarTexto(texto);
        if (!cancelado) setVerificacionComentario({ texto, palabras });
      } catch {
        if (!cancelado) setVerificacionComentario({ texto, palabras: [] });
      }
    }, 500);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [textoComentario]);

  async function cargarComentarios() {
    if (comentariosCargados || cargandoComentarios) return;
    setCargandoComentarios(true);
    setErrorComentarios('');
    try {
      const datos = await listarComentariosPublicacion(publicacion.id);
      setComentariosPublicacion(datos.comentarios);
      setComentariosCargados(true);
    } catch (error) {
      setErrorComentarios(
        error.response?.data?.mensaje || 'No se pudieron cargar los comentarios',
      );
    } finally {
      setCargandoComentarios(false);
    }
  }

  function alternarComentarios() {
    if (comentariosAbiertos) {
      setComentariosAbiertos(false);
      return;
    }

    setComentariosAbiertos(true);
    cargarComentarios();
  }

  async function enviarComentario(event) {
    event.preventDefault();
    const texto = textoComentario.trim();
    if (!texto || guardandoComentario || comentarioBloqueado) return;

    setGuardandoComentario(true);
    setErrorComentarios('');
    try {
      const datos = await crearComentarioPublicacion(publicacion.id, texto);
      setComentariosPublicacion((actuales) => [...actuales, datos.comentario]);
      setComentariosCargados(true);
      setTextoComentario('');
      setVerificacionComentario({ texto: '', palabras: [] });
      onComentarioCreado(publicacion.id);
    } catch (error) {
      if (error.response?.data?.error === 'CONTENIDO_INAPROPIADO') {
        setVerificacionComentario({
          texto,
          palabras: error.response.data.palabras || [],
        });
      } else {
        setErrorComentarios(
          error.response?.data?.mensaje || 'No se pudo guardar el comentario',
        );
      }
    } finally {
      setGuardandoComentario(false);
    }
  }

  async function manejarReaccionComentario(comentarioId, tipo) {
    const datos = await reaccionarComentarioPublicacion(publicacion.id, comentarioId, tipo);
    setComentariosPublicacion((actuales) => actuales.map((comentario) => {
      if (comentario.id !== comentarioId) return comentario;

      const conteos = { ...comentario.reacciones };
      if (comentario.mi_reaccion) {
        conteos[comentario.mi_reaccion] = Math.max(
          0,
          Number(conteos[comentario.mi_reaccion] || 0) - 1,
        );
      }
      if (datos.reaccion) {
        conteos[datos.reaccion.tipo] = Number(conteos[datos.reaccion.tipo] || 0) + 1;
      }
      return {
        ...comentario,
        reacciones: conteos,
        mi_reaccion: datos.reaccion?.tipo || null,
      };
    }));
  }

  async function editarComentario(comentarioId, texto) {
    const datos = await editarComentarioPublicacion(publicacion.id, comentarioId, texto);
    setComentariosPublicacion((actuales) => actuales.map((comentario) => (
      comentario.id === comentarioId
        ? { ...comentario, ...datos.comentario }
        : comentario
    )));
  }

  async function quitarComentario(comentarioId, borrarPermanentemente = false) {
    const comentario = comentariosPublicacion.find((item) => item.id === comentarioId);
    if (borrarPermanentemente) {
      await borrarComentarioPermanentementePublicacion(publicacion.id, comentarioId);
    } else {
      await darDeBajaComentarioPublicacion(publicacion.id, comentarioId);
    }
    setComentariosPublicacion((actuales) => actuales.filter(
      (comentario) => comentario.id !== comentarioId,
    ));
    if (Number(comentario?.activo) === 1) {
      onComentarioEliminado(publicacion.id);
    }
  }

  function eliminarComentario(comentarioId) {
    return quitarComentario(comentarioId);
  }

  function borrarComentarioPermanentemente(comentarioId) {
    return quitarComentario(comentarioId, true);
  }

  useEffect(() => {
    if (!menuAbierto) return undefined;
    const alHacerClickAfuera = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuAbierto(false);
    };
    const alPresionarEscape = (event) => {
      if (event.key === 'Escape') setMenuAbierto(false);
    };
    document.addEventListener('pointerdown', alHacerClickAfuera);
    document.addEventListener('keydown', alPresionarEscape);
    return () => {
      document.removeEventListener('pointerdown', alHacerClickAfuera);
      document.removeEventListener('keydown', alPresionarEscape);
    };
  }, [menuAbierto]);

  useEffect(() => {
    if (!selectorReaccionesAbierto) return undefined;
    const alHacerClickAfuera = (event) => {
      if (!reaccionesRef.current?.contains(event.target)) setSelectorReaccionesAbierto(false);
    };
    const alPresionarEscape = (event) => {
      if (event.key === 'Escape') setSelectorReaccionesAbierto(false);
    };
    document.addEventListener('pointerdown', alHacerClickAfuera);
    document.addEventListener('keydown', alPresionarEscape);
    return () => {
      document.removeEventListener('pointerdown', alHacerClickAfuera);
      document.removeEventListener('keydown', alPresionarEscape);
    };
  }, [selectorReaccionesAbierto]);

  return (
    <article className="feed__tarjeta">
      <header className="feed__autor">
        <div className="feed__autor-identidad">
          <div className="feed__avatar" style={{ background: color }} aria-hidden="true">
            {iniciales(publicacion.autor)}
          </div>
          <div>
            <p className="feed__nombre">
              {publicacion.autor}
              {' '}
              <Etiqueta
                codigo={publicacion.disciplina}
                nombre={publicacion.disciplina_nombre || publicacion.disciplina}
              />
            </p>
            <p className="feed__hace">{publicacion.hace}</p>
          </div>
        </div>
        {(!publicacion.eliminada || puedeEliminarPermanentemente) && (
          <div className="feed__opciones" ref={menuRef}>
            <button
              type="button"
              className="feed__opciones-boton"
              aria-label="Opciones de la publicación"
              aria-expanded={menuAbierto}
              onClick={() => setMenuAbierto((abierto) => !abierto)}
            >
              <Icono nombre="opciones" />
            </button>
            {menuAbierto && (
              <div className="feed__opciones-menu" role="menu">
                {publicacion.eliminada ? (
                  puedeEliminarPermanentemente && (
                    <button
                      type="button"
                      className="feed__opciones-eliminar"
                      role="menuitem"
                      onClick={() => {
                        setMenuAbierto(false);
                        onBorrarPermanentemente(publicacion);
                      }}
                    >
                      Borrar permanentemente
                    </button>
                  )
                ) : (
                  <>
                    {esPropia ? (
                      <>
                        <button type="button" role="menuitem" onClick={() => {
                          setMenuAbierto(false);
                          onEditar(publicacion);
                        }}>Editar publicación</button>
                        <button type="button" className="feed__opciones-eliminar" role="menuitem" onClick={() => {
                          setMenuAbierto(false);
                          onSolicitarBaja(publicacion);
                        }}>Eliminar publicación</button>
                      </>
                    ) : !puedeEliminarPermanentemente && (
                      <button type="button" role="menuitem" onClick={() => {
                        setMenuAbierto(false);
                        onDenunciar(publicacion);
                      }}>Denunciar publicación</button>
                    )}
                    {puedeEliminarPermanentemente && (
                      <button
                        type="button"
                        className="feed__opciones-eliminar"
                        role="menuitem"
                        onClick={() => {
                          setMenuAbierto(false);
                          onBorrarPermanentemente(publicacion);
                        }}
                      >
                        Borrar permanentemente
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </header>

      {publicacion.eliminada && (
        <p className="feed__baja-etiqueta">
          Dada de baja el {formatearFecha(publicacion.fecha_eliminacion)}
        </p>
      )}

      <p className="feed__texto">
        {publicacion.texto}
        {publicacion.enlace_url && (
          <>
            {' '}
            <a className="feed__enlace" href={publicacion.enlace_url} target="_blank" rel="noreferrer">
              Ver enlace
            </a>
          </>
        )}
      </p>

      {publicacion.imagenes?.length > 0 && (
        <div className="feed__galeria">
          {publicacion.imagenes.map((imagen) => (
            <button
              key={imagen.id}
              type="button"
              className="feed__imagen-boton"
              onClick={() => onAbrirImagen(imagen)}
              aria-label="Ampliar imagen"
            >
              <ImagenPublicacion
                className="feed__imagen-real"
                url={imagen.url}
                alt="Imagen de la publicación"
              />
            </button>
          ))}
        </div>
      )}

      {!publicacion.eliminada && (
        <footer className="feed__acciones">
          <div className="feed__reaccion-contenedor" ref={reaccionesRef}>
            <button
              type="button"
              className={`feed__accion ${reaccionActiva ? 'feed__accion--activa' : ''}`}
              onClick={() => setSelectorReaccionesAbierto((abierto) => !abierto)}
              aria-expanded={selectorReaccionesAbierto}
              aria-label={reaccionActiva ? `Reaccionaste: ${reaccionActiva.nombre}` : 'Reaccionar'}
            >
              <img
                className="feed__reaccion-icono"
                src={reaccionActiva?.imagen || obtenerReaccion('recomendar').imagen}
                alt=""
              />
              {reaccionActiva?.nombre || 'Recomendar'}
              {totalReacciones > 0 && (
                <span className="feed__reaccion-total">{totalReacciones}</span>
              )}
            </button>
            {selectorReaccionesAbierto && (
              <div className="feed__reaccion-selector" role="group" aria-label="Elegí una reacción">
                {REACCIONES.map((reaccion) => (
                  <button
                    className={`feed__reaccion-opcion ${miReaccion === reaccion.tipo ? 'feed__reaccion-opcion--activa' : ''}`}
                    key={reaccion.tipo}
                    type="button"
                    disabled={guardandoReaccion || reaccionando}
                    aria-pressed={miReaccion === reaccion.tipo}
                    onClick={async () => {
                      setErrorReaccion('');
                      setGuardandoReaccion(true);
                      try {
                        await onReaccionar(publicacion.id, reaccion.tipo);
                        setSelectorReaccionesAbierto(false);
                      } catch (error) {
                        setErrorReaccion(
                          error.response?.data?.mensaje || 'No se pudo guardar la reacción',
                        );
                      } finally {
                        setGuardandoReaccion(false);
                      }
                    }}
                  >
                    <img src={reaccion.imagen} alt="" />
                    <span>{reaccion.nombre}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            className="feed__accion"
            onClick={alternarComentarios}
            aria-expanded={comentariosAbiertos}
          >
            <Icono nombre="comentario" tamano={22} />
            {comentarios} comentarios
          </button>
        </footer>
      )}
      {errorReaccion && <p className="feed__comentario-error" role="alert">{errorReaccion}</p>}

      {comentariosAbiertos && !publicacion.eliminada && (
        <section className="feed__comentarios" aria-label="Comentarios de la publicación">
          {cargandoComentarios && <p className="feed__pie">Cargando comentarios…</p>}
          {errorComentarios && <p className="feed__comentario-error" role="alert">{errorComentarios}</p>}
          {!cargandoComentarios && comentariosCargados && (
            comentariosPublicacion.length > 0 ? (
              <ul className="feed__comentarios-lista">
                {comentariosPublicacion.map((comentario) => (
                  <ComentarioFeed
                    comentario={comentario}
                    key={comentario.id}
                    usuarioId={usuarioId}
                    puedeEliminarPermanentemente={puedeEliminarPermanentemente}
                    onReaccionar={manejarReaccionComentario}
                    onEditar={editarComentario}
                    onEliminar={eliminarComentario}
                    onBorrarPermanentemente={borrarComentarioPermanentemente}
                  />
                ))}
              </ul>
            ) : !errorComentarios && (
              <p className="feed__pie">Todavía no hay comentarios. Sé el primero.</p>
            )
          )}
          {errorComentarios && !comentariosCargados && (
            <button
              type="button"
              className="feed__comentario-reintentar"
              onClick={cargarComentarios}
            >
              Reintentar
            </button>
          )}
          {comentariosCargados && (
            <form className="feed__comentario-form" onSubmit={enviarComentario}>
              <div className="feed__comentario-campo">
                <textarea
                  className="feed__comentario-input"
                  aria-label="Escribí un comentario"
                  placeholder="Escribí un comentario…"
                  value={textoComentario}
                  onChange={(event) => {
                    const texto = event.target.value;
                    setTextoComentario(texto);
                    if (!texto.trim()) setVerificacionComentario({ texto: '', palabras: [] });
                  }}
                  maxLength={2000}
                  rows={2}
                />
                {comentarioBloqueado && (
                  <p className="feed__comentario-ayuda">
                    No se permiten palabras inapropiadas.
                  </p>
                )}
              </div>
              <button
                type="submit"
                className="feed__comentario-enviar"
                disabled={!textoComentario.trim() || guardandoComentario || comentarioBloqueado}
              >
                {guardandoComentario ? 'Enviando…' : 'Comentar'}
              </button>
            </form>
          )}
        </section>
      )}
    </article>
  );
}

// Pantalla de inicio: vista previa del feed comunitario (wireframe 02).
// Mobile-first: en el celular, una columna con menú inferior; desde 768px,
// barra superior completa; desde 1024px, tres columnas (ver Inicio.css).
// Los datos son de ejemplo hasta implementar CU08 y CU09.
function Inicio() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const { id: grupoId } = useParams();
  const puedeVerPublicacionesDadasDeBaja = esAdministrador(usuario.rol);
  const [filtro, setFiltro] = useState('todo');
  const [reaccionesEnCurso, setReaccionesEnCurso] = useState({});
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const [aviso, setAviso] = useState('');
  const [saliendo, setSaliendo] = useState(false);
  const [publicacionAbierta, setPublicacionAbierta] = useState(false);
  const [publicacionEditando, setPublicacionEditando] = useState(null);
  const [disciplinasApi, setDisciplinasApi] = useState([]);
  const [textoPublicacion, setTextoPublicacion] = useState('');
  const [enlacePublicacion, setEnlacePublicacion] = useState('');
  const [disciplinaPublicacion, setDisciplinaPublicacion] = useState('');
  const [errorDisciplinas, setErrorDisciplinas] = useState('');
  const [imagenesPublicacion, setImagenesPublicacion] = useState([]);
  const [imagenesExistentes, setImagenesExistentes] = useState([]);
  const [imagenesEliminar, setImagenesEliminar] = useState([]);
  const [estadoPublicaciones, setEstadoPublicaciones] = useState('activas');
  const [confirmacionBorrado, setConfirmacionBorrado] = useState(null);
  const [borrandoPublicacion, setBorrandoPublicacion] = useState(false);
  const [errorBorrado, setErrorBorrado] = useState('');
  const [guardandoPublicacion, setGuardandoPublicacion] = useState(false);
  const [errorPublicacion, setErrorPublicacion] = useState('');
  // CU04 (RF43): palabras inapropiadas encontradas en el texto de la publicación
  // Se guarda qué texto se verificó: si el usuario ya lo cambió, el aviso sigue
  // a la vista hasta la próxima verificación, pero no bloquea el botón.
  const [verificacion, setVerificacion] = useState({ texto: '', palabras: [] });
  const palabrasInapropiadas = verificacion.palabras;
  const textoBloqueado = palabrasInapropiadas.length > 0
    && verificacion.texto === textoPublicacion.trim();
  const [publicacionesApi, setPublicacionesApi] = useState([]);
  const [feedSolicitado, setFeedSolicitado] = useState(null);
  const [misGrupos, setMisGrupos] = useState([]);
  const [cargandoGrupos, setCargandoGrupos] = useState(true);
  const [errorGrupos, setErrorGrupos] = useState('');
  const [cargandoPublicaciones, setCargandoPublicaciones] = useState(true);
  const [errorFeed, setErrorFeed] = useState('');
  const [revisionFeed, setRevisionFeed] = useState(0);
  const [imagenAmpliada, setImagenAmpliada] = useState(null);
  const [zoomImagen, setZoomImagen] = useState(1);
  const distanciaPinza = useRef(0);
  const zoomInicialPinza = useRef(1);
  const filtrosDisciplina = [
    ['todo', 'Todo'],
    ...disciplinasApi.map(({ codigo, nombre }) => [codigo, nombre]),
  ];
  const grupoSeleccionado = grupoId
    ? misGrupos.find((grupo) => Number(grupo.id) === Number(grupoId))
    : null;
  const claveFeed = JSON.stringify([
    grupoId || '',
    filtro,
    revisionFeed,
    estadoPublicaciones,
    puedeVerPublicacionesDadasDeBaja,
  ]);

  useEffect(() => {
    let cancelado = false;
    listarMisGrupos()
      .then((datos) => {
        if (!cancelado) setMisGrupos(datos.grupos);
      })
      .catch(() => {
        if (!cancelado) setErrorGrupos('No se pudieron cargar tus grupos');
      })
      .finally(() => {
        if (!cancelado) setCargandoGrupos(false);
      });
    return () => { cancelado = true; };
  }, []);

  useEffect(() => {
    let cancelado = false;
    listarDisciplinasPublicacion()
      .then((datos) => {
        if (!cancelado) setDisciplinasApi(datos.disciplinas);
      })
      .catch(() => {
        if (!cancelado) {
          setErrorDisciplinas('No se pudieron cargar las disciplinas');
          setErrorPublicacion('No se pudieron cargar las disciplinas');
        }
      });
    return () => { cancelado = true; };
  }, []);

  useEffect(() => {
    let cancelado = false;
    if (grupoId && cargandoGrupos) return () => { cancelado = true; };

    Promise.resolve()
      .then(() => {
        if (grupoId && !grupoSeleccionado) {
          throw new Error('No pertenecés a este grupo o ya no está disponible.');
        }
        return listarPublicaciones({
          disciplina: filtro === 'todo' ? undefined : filtro,
          limite: 50,
          estado: puedeVerPublicacionesDadasDeBaja ? estadoPublicaciones : 'activas',
          grupo_id: grupoId ? Number(grupoId) : undefined,
        });
      })
      .then((datos) => {
        if (!cancelado) {
          setErrorFeed('');
          setFeedSolicitado(claveFeed);
          setPublicacionesApi(datos.publicaciones.map((publicacion) => ({
            id: publicacion.id,
            usuario_id: publicacion.usuario_id,
            autor: `${publicacion.autor_nombre} ${publicacion.autor_apellido}`.trim(),
            disciplina: publicacion.disciplina_codigo,
            disciplina_id: publicacion.disciplina_id,
            disciplina_nombre: publicacion.disciplina_nombre,
            hace: formatearFecha(publicacion.fecha_creacion),
            texto: publicacion.texto,
            enlace_url: publicacion.enlace_url,
            imagenes: publicacion.imagenes,
            eliminada: publicacion.fecha_eliminacion !== null,
            fecha_eliminacion: publicacion.fecha_eliminacion,
            reacciones: publicacion.reacciones || {},
            miReaccion: publicacion.mi_reaccion || null,
            comentarios: Number(publicacion.cantidad_comentarios) || 0,
          })));
        }
      })
      .catch((error) => {
        if (!cancelado) {
          setErrorFeed(error.message === 'No pertenecés a este grupo o ya no está disponible.'
            ? error.message
            : 'No se pudieron cargar las publicaciones');
          setFeedSolicitado(claveFeed);
          setPublicacionesApi([]);
        }
      })
      .finally(() => {
        if (!cancelado) setCargandoPublicaciones(false);
      });
    return () => { cancelado = true; };
  }, [
    filtro,
    revisionFeed,
    estadoPublicaciones,
    puedeVerPublicacionesDadasDeBaja,
    grupoId,
    grupoSeleccionado,
    cargandoGrupos,
    claveFeed,
  ]);

  useEffect(() => {
    if (!aviso) return undefined;
    const temporizador = setTimeout(() => setAviso(''), 2500);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  // El menú de la cuenta se cierra con Escape.
  useEffect(() => {
    if (!perfilAbierto) return undefined;
    const alPresionar = (e) => e.key === 'Escape' && setPerfilAbierto(false);
    document.addEventListener('keydown', alPresionar);
    return () => document.removeEventListener('keydown', alPresionar);
  }, [perfilAbierto]);

  useEffect(() => {
    if (!imagenAmpliada) return undefined;
    const alPresionar = (event) => event.key === 'Escape' && setImagenAmpliada(null);
    const scrollOriginal = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', alPresionar);
    return () => {
      document.removeEventListener('keydown', alPresionar);
      document.body.style.overflow = scrollOriginal;
    };
  }, [imagenAmpliada]);

  useEffect(() => {
    if (!confirmacionBorrado || borrandoPublicacion) return undefined;
    const alPresionar = (event) => {
      if (event.key === 'Escape') {
        setConfirmacionBorrado(null);
        setErrorBorrado('');
      }
    };
    document.addEventListener('keydown', alPresionar);
    return () => document.removeEventListener('keydown', alPresionar);
  }, [confirmacionBorrado, borrandoPublicacion]);

  const publicaciones = publicacionesApi;

  const proximamente = () => setAviso('Disponible en los próximos sprints');

  function registrarComentario(publicacionId) {
    setPublicacionesApi((actuales) => actuales.map((publicacion) => (
      publicacion.id === publicacionId
        ? { ...publicacion, comentarios: publicacion.comentarios + 1 }
        : publicacion
    )));
  }

  function registrarComentarioEliminado(publicacionId) {
    setPublicacionesApi((actuales) => actuales.map((publicacion) => (
      publicacion.id === publicacionId
        ? { ...publicacion, comentarios: Math.max(0, publicacion.comentarios - 1) }
        : publicacion
    )));
  }

  async function guardarReaccion(publicacionId, tipo) {
    setReaccionesEnCurso((actuales) => ({ ...actuales, [publicacionId]: true }));
    try {
      const datos = await reaccionarPublicacion(publicacionId, tipo);
      setPublicacionesApi((actuales) => actuales.map((publicacion) => {
        if (publicacion.id !== publicacionId) return publicacion;

        const conteos = { ...publicacion.reacciones };
        if (publicacion.miReaccion) {
          conteos[publicacion.miReaccion] = Math.max(
            0,
            Number(conteos[publicacion.miReaccion] || 0) - 1,
          );
        }
        if (datos.reaccion) {
          conteos[datos.reaccion.tipo] = Number(conteos[datos.reaccion.tipo] || 0) + 1;
        }
        return { ...publicacion, reacciones: conteos, miReaccion: datos.reaccion?.tipo || null };
      }));
    } finally {
      setReaccionesEnCurso((actuales) => ({ ...actuales, [publicacionId]: false }));
    }
  }

  const nombreCompleto = `${usuario.nombre} ${usuario.apellido || ''}`.trim();
  const rol = NOMBRES_ROL[usuario.rol] || usuario.rol;

  async function handleLogout() {
    setSaliendo(true);
    await logout();
    navigate('/login', { replace: true });
  }

  // CU04 (RF43): mientras se escribe, se revisa el texto contra la lista de palabras
  // inapropiadas (esperando a que se deje de tipear). El backend igual lo vuelve a
  // revisar al publicar, así que si esta consulta falla no se bloquea nada.
  useEffect(() => {
    if (!publicacionAbierta) return undefined;
    const texto = textoPublicacion.trim();
    if (!texto) return undefined; // el aviso se limpia en cambiarTextoPublicacion
    let cancelado = false;
    const espera = setTimeout(async () => {
      try {
        const palabras = await verificarTexto(texto);
        if (!cancelado) setVerificacion({ texto, palabras });
      } catch {
        if (!cancelado) setVerificacion({ texto, palabras: [] });
      }
    }, 500);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [textoPublicacion, publicacionAbierta]);

  function cambiarTextoPublicacion(texto) {
    setTextoPublicacion(texto);
    if (!texto.trim()) setVerificacion({ texto: '', palabras: [] });
  }

  function abrirPublicacion() {
    setErrorPublicacion('');
    setPublicacionEditando(null);
    setTextoPublicacion('');
    setEnlacePublicacion('');
    setDisciplinaPublicacion('');
    setImagenesPublicacion([]);
    setImagenesExistentes([]);
    setImagenesEliminar([]);
    setVerificacion({ texto: '', palabras: [] });
    setPublicacionAbierta(true);
  }

  function cerrarPublicacion() {
    if (guardandoPublicacion) return;
    setPublicacionAbierta(false);
    setErrorPublicacion('');
    setPublicacionEditando(null);
  }

  function abrirEdicion(publicacion) {
    setErrorPublicacion('');
    setPublicacionEditando(publicacion);
    setTextoPublicacion(publicacion.texto);
    setEnlacePublicacion(publicacion.enlace_url || '');
    setDisciplinaPublicacion(String(publicacion.disciplina_id));
    setImagenesPublicacion([]);
    setImagenesExistentes(publicacion.imagenes);
    setImagenesEliminar([]);
    setVerificacion({ texto: '', palabras: [] });
    setPublicacionAbierta(true);
  }

  function solicitarBajaPublicacion(publicacion) {
    setErrorBorrado('');
    setConfirmacionBorrado({ publicacion, tipo: 'baja' });
  }

  function solicitarBorradoPermanente(publicacion) {
    setErrorBorrado('');
    setConfirmacionBorrado({ publicacion, tipo: 'permanente' });
  }

  async function confirmarBorradoPublicacion() {
    if (!confirmacionBorrado || borrandoPublicacion) return;
    const { publicacion, tipo } = confirmacionBorrado;
    setBorrandoPublicacion(true);
    setErrorBorrado('');
    try {
      if (tipo === 'permanente') {
        const resultado = await borrarPermanentementePublicacion(publicacion.id);
        setAviso(
          resultado.archivosNoEliminados?.length
            ? `Publicación borrada; no se pudieron quitar ${resultado.archivosNoEliminados.length} archivo(s)`
            : 'Publicación borrada permanentemente',
        );
      } else {
        await darDeBajaPublicacion(publicacion.id);
        setAviso('Publicación dada de baja');
      }
      setConfirmacionBorrado(null);
      setRevisionFeed((revision) => revision + 1);
    } catch (error) {
      setErrorBorrado(
        error.response?.data?.mensaje
          || (tipo === 'permanente'
            ? 'No se pudo borrar permanentemente la publicación'
            : 'No se pudo dar de baja la publicación'),
      );
    } finally {
      setBorrandoPublicacion(false);
    }
  }

  function denunciarPublicacion() {
    setAviso('La opción de denunciar estará disponible más adelante');
  }

  function cerrarImagen() {
    setImagenAmpliada(null);
    setZoomImagen(1);
  }

  function abrirImagen(imagen) {
    setZoomImagen(1);
    setImagenAmpliada(imagen);
  }

  function cambiarZoom(diferencia) {
    setZoomImagen((zoom) => Math.min(4, Math.max(0.5, Number((zoom + diferencia).toFixed(2)))));
  }

  function iniciarPinza(event) {
    if (event.touches.length !== 2) return;
    const [primerDedo, segundoDedo] = event.touches;
    distanciaPinza.current = Math.hypot(
      segundoDedo.clientX - primerDedo.clientX,
      segundoDedo.clientY - primerDedo.clientY,
    );
    zoomInicialPinza.current = zoomImagen;
  }

  function moverPinza(event) {
    if (event.touches.length !== 2 || distanciaPinza.current === 0) return;
    event.preventDefault();
    const [primerDedo, segundoDedo] = event.touches;
    const distanciaActual = Math.hypot(
      segundoDedo.clientX - primerDedo.clientX,
      segundoDedo.clientY - primerDedo.clientY,
    );
    const siguienteZoom = zoomInicialPinza.current * (distanciaActual / distanciaPinza.current);
    setZoomImagen(Math.min(4, Math.max(0.5, siguienteZoom)));
  }

  async function publicar(event) {
    event.preventDefault();
    setErrorPublicacion('');
    if (textoBloqueado) return;
    if (!textoPublicacion.trim()) {
      setErrorPublicacion('Escribí el texto de la publicación');
      return;
    }
    if (!disciplinaPublicacion) {
      setErrorPublicacion('Seleccioná una disciplina');
      return;
    }

    setGuardandoPublicacion(true);
    try {
      const datosPublicacion = {
        texto: textoPublicacion,
        enlaceUrl: enlacePublicacion,
        disciplinaId: Number(disciplinaPublicacion),
      };
      if (publicacionEditando) {
        await editarPublicacion(publicacionEditando.id, {
          ...datosPublicacion,
          imagenes: imagenesPublicacion,
          imagenesEliminar,
        });
      } else {
        await crearPublicacion({
          ...datosPublicacion,
          imagenes: imagenesPublicacion,
          grupoId: grupoId ? Number(grupoId) : undefined,
        });
      }
      setTextoPublicacion('');
      setEnlacePublicacion('');
      setDisciplinaPublicacion('');
      setImagenesPublicacion([]);
      setImagenesExistentes([]);
      setImagenesEliminar([]);
      setPublicacionAbierta(false);
      setPublicacionEditando(null);
      setRevisionFeed((revision) => revision + 1);
      setAviso(publicacionEditando ? 'Publicación actualizada' : 'Publicación creada');
    } catch (err) {
      if (err.response?.data?.error === 'CONTENIDO_INAPROPIADO') {
        setVerificacion({
          texto: textoPublicacion.trim(),
          palabras: err.response.data.palabras || [],
        });
      } else {
        setErrorPublicacion(
          err.response?.data?.mensaje
            || (publicacionEditando
              ? 'No se pudo guardar la publicación'
              : 'No se pudo crear la publicación'),
        );
      }
    } finally {
      setGuardandoPublicacion(false);
    }
  }

  return (
    <div className="feed">
      <header className="feed__barra">
        <div className="feed__barra-interior">
          <h1 className="feed__logo">
            TUMO<span>NET</span>
          </h1>

          <button type="button" className="feed__busqueda" onClick={proximamente}>
            <Icono nombre="buscar" tamano={20} />
            <span>Buscar personas, proyectos o talleres…</span>
          </button>

          <div className="feed__iconos">
            <button type="button" className="feed__publicar-web" onClick={abrirPublicacion}>
              <Icono nombre="mas" tamano={20} />
              Publicar
            </button>
            <button
              type="button"
              className="feed__icono feed__solo-movil"
              aria-label="Buscar"
              onClick={proximamente}
            >
              <Icono nombre="buscar" />
            </button>
            <button
              type="button"
              className="feed__icono feed__icono--notificacion"
              aria-label="Notificaciones"
              onClick={proximamente}
            >
              <Icono nombre="campana" />
            </button>
            <button
              type="button"
              className="feed__cuenta"
              aria-label="Mi cuenta"
              aria-expanded={perfilAbierto}
              onClick={() => setPerfilAbierto((abierto) => !abierto)}
            >
              <span className="feed__avatar feed__avatar--chico" aria-hidden="true">
                {iniciales(nombreCompleto)}
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="feed__cuerpo">
        {/* Columna izquierda (solo en pantallas anchas) */}
        <aside className="feed__lateral" aria-label="Mi cuenta y navegación">
          <section className="feed__panel feed__usuario">
            <div className="feed__avatar feed__avatar--mediano" aria-hidden="true">
              {iniciales(nombreCompleto)}
            </div>
            <div>
              <p className="feed__usuario-nombre">{nombreCompleto}</p>
              <p className="feed__hace">{rol}</p>
            </div>
          </section>

          <section className="feed__panel feed__grupos" aria-label="Mis grupos">
            <h2 className="feed__grupos-titulo">Mis grupos</h2>
            {cargandoGrupos && <p className="feed__grupos-mensaje">Cargando grupos…</p>}
            {errorGrupos && <p className="feed__grupos-mensaje" role="alert">{errorGrupos}</p>}
            {!cargandoGrupos && !errorGrupos && misGrupos.length === 0 && (
              <p className="feed__grupos-mensaje">Todavía no pertenecés a ningún grupo.</p>
            )}
            {misGrupos.length > 0 && (
              <ul className="feed__grupo-lista">
                {misGrupos.map((grupo) => (
                  <li key={grupo.id}>
                    <NavLink
                      to={`/inicio/grupos/${grupo.id}`}
                      className={({ isActive }) => (
                        `feed__grupo-link ${isActive ? 'feed__grupo-link--activo' : ''}`
                      )}
                      aria-current={Number(grupo.id) === Number(grupoId) ? 'page' : undefined}
                    >
                      {grupo.nombre}
                    </NavLink>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <nav className="feed__panel feed__nav-web" aria-label="Navegación principal">
            <NavLink
              to="/inicio"
              className={`feed__nav-item ${grupoId ? '' : 'feed__nav-item--activo'}`}
              aria-current={grupoId ? undefined : 'page'}
            >
              <Icono nombre="inicio" relleno tamano={22} />
              Inicio
            </NavLink>
            {esTrabajador(usuario.rol) && (
              <>
                <button
                  type="button"
                  className="feed__nav-item"
                  onClick={() => navigate('/administracion/usuarios')}
                >
                  <Icono nombre="perfil" tamano={22} />
                  Usuarios
                </button>
                <button
                  type="button"
                  className="feed__nav-item"
                  onClick={() => navigate('/administracion/usuarios/nuevo')}
                >
                  <Icono nombre="mas" tamano={22} />
                  Crear usuario
                </button>
              </>
            )}
            {/* Grupos: todos (los estudiantes ven los suyos) */}
            <button
              type="button"
              className={`feed__nav-item ${grupoId ? 'feed__nav-item--activo' : ''}`}
              onClick={() => navigate('/administracion/grupos')}
            >
              <Icono nombre="perfil" tamano={22} />
              Grupos
            </button>
            {esAdministrador(usuario.rol) && (
              <button
                type="button"
                className="feed__nav-item"
                onClick={() => navigate('/administracion/palabras')}
              >
                <Icono nombre="megafono" tamano={22} />
                Palabras inapropiadas
              </button>
            )}
            {esTrabajador(usuario.rol) && (
              <button
                type="button"
                className="feed__nav-item"
                onClick={() => navigate('/administracion/turnos')}
              >
                <Icono nombre="reloj" tamano={22} />
                Turnos
              </button>
            )}
            <button type="button" className="feed__nav-item" onClick={proximamente}>
              <Icono nombre="buscar" tamano={22} />
              Buscar
            </button>
            <button type="button" className="feed__nav-item" onClick={proximamente}>
              <Icono nombre="campana" tamano={22} />
              Comunicados
            </button>
            <button type="button" className="feed__nav-item" onClick={proximamente}>
              <Icono nombre="perfil" tamano={22} />
              Mi perfil
            </button>
            <hr className="feed__separador" />
            <button
              type="button"
              className="feed__nav-item"
              onClick={handleLogout}
              disabled={saliendo}
            >
              <Icono nombre="salir" tamano={22} />
              {saliendo ? 'Cerrando sesión…' : 'Cerrar sesión'}
            </button>
          </nav>
        </aside>

        <main className="feed__principal">
          <nav className="feed__filtros" aria-label="Filtrar por disciplina">
            {filtrosDisciplina.map(([clave, nombre]) => (
              <button
                key={clave}
                type="button"
                className={`feed__filtro ${filtro === clave ? 'feed__filtro--activo' : ''}`}
                aria-pressed={filtro === clave}
                onClick={() => setFiltro(clave)}
              >
                {nombre}
              </button>
            ))}
          </nav>
          {errorDisciplinas && <p className="feed__pie" role="alert">{errorDisciplinas}</p>}

          <div className="feed__contenido">
            <div className="feed__bienvenida">
              <p className="feed__saludo">
                {grupoSeleccionado
                  ? <>Novedades de <strong>{grupoSeleccionado.nombre}</strong></>
                  : <>¡Hola, <strong>{usuario.nombre}</strong>! Esto es lo nuevo en la comunidad.</>}
              </p>
              {puedeVerPublicacionesDadasDeBaja && (
                <button
                  type="button"
                  className={`feed__estado-cabecera ${estadoPublicaciones === 'activas' ? 'feed__estado-cabecera--activas' : ''}`}
                  aria-pressed={estadoPublicaciones === 'dadas_de_baja'}
                  aria-label={`Mostrar publicaciones ${estadoPublicaciones === 'activas' ? 'dadas de baja' : 'activas'}`}
                  onClick={() => {
                    setCargandoPublicaciones(true);
                    setEstadoPublicaciones((estado) => (
                      estado === 'activas' ? 'dadas_de_baja' : 'activas'
                    ));
                  }}
                >
                  {estadoPublicaciones === 'activas' ? 'Activas' : 'Dadas de baja'}
                </button>
              )}
            </div>

            {/* En pantallas anchas el comunicado va en la columna derecha */}
            {!grupoId && filtro === 'todo' && <Comunicado className="feed__comunicado--en-feed" />}

            {(cargandoPublicaciones || feedSolicitado !== claveFeed) && (
              <p className="feed__pie">Cargando publicaciones…</p>
            )}
            {feedSolicitado === claveFeed && errorFeed && (
              <p className="feed__pie" role="alert">{errorFeed}</p>
            )}
            {feedSolicitado === claveFeed && !errorFeed && publicaciones.length === 0 && (
              <p className="feed__pie">Todavía no hay publicaciones en esta disciplina.</p>
            )}

            {feedSolicitado === claveFeed && !errorFeed && publicaciones.map((p) => (
              <Publicacion
                key={p.id}
                publicacion={p}
                usuarioId={usuario.id}
                miReaccion={p.miReaccion}
                reacciones={p.reacciones}
                onReaccionar={guardarReaccion}
                reaccionando={Boolean(reaccionesEnCurso[p.id])}
                onComentarioCreado={registrarComentario}
                onComentarioEliminado={registrarComentarioEliminado}
                onAbrirImagen={abrirImagen}
                onEditar={abrirEdicion}
                onSolicitarBaja={solicitarBajaPublicacion}
                onBorrarPermanentemente={solicitarBorradoPermanente}
                onDenunciar={denunciarPublicacion}
                puedeEliminarPermanentemente={puedeVerPublicacionesDadasDeBaja}
              />
            ))}
          </div>
        </main>

        {/* Columna derecha (solo en pantallas anchas) */}
        <aside className="feed__extra" aria-label="Novedades">
          {!grupoId && <Comunicado />}

          {!grupoId && <section className="feed__panel">
            <h2 className="feed__panel-titulo">Disciplinas</h2>
            <ul className="feed__disciplinas">
              {disciplinasApi.map((disciplina) => (
                <li key={disciplina.codigo}>
                  <button
                    type="button"
                    className={`feed__disciplina ${filtro === disciplina.codigo ? 'feed__disciplina--activa' : ''}`}
                    aria-pressed={filtro === disciplina.codigo}
                    onClick={() => setFiltro(
                      filtro === disciplina.codigo ? 'todo' : disciplina.codigo,
                    )}
                  >
                    <span
                      className="feed__punto"
                      style={{ background: obtenerEstiloDisciplina(disciplina.codigo).texto }}
                      aria-hidden="true"
                    />
                    <span className="feed__disciplina-nombre">{disciplina.nombre}</span>
                    <span className="feed__cantidad">
                      {publicacionesApi.filter((p) => p.disciplina === disciplina.codigo).length}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>}
        </aside>
      </div>

      {imagenAmpliada && (
        <div
          className="imagen__visor"
          role="dialog"
          aria-modal="true"
          aria-label="Visor de imagen"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) cerrarImagen();
          }}
        >
          <div className="imagen__herramientas">
            <button type="button" onClick={() => cambiarZoom(-0.25)} aria-label="Alejar">−</button>
            <button type="button" onClick={() => setZoomImagen(1)} aria-label="Restablecer zoom">
              {Math.round(zoomImagen * 100)}%
            </button>
            <button type="button" onClick={() => cambiarZoom(0.25)} aria-label="Acercar">+</button>
            <button type="button" className="imagen__cerrar" onClick={cerrarImagen} aria-label="Cerrar">
              ×
            </button>
          </div>
          <div
            className="imagen__contenedor"
            onWheel={(event) => {
              event.preventDefault();
              event.stopPropagation();
              cambiarZoom(event.deltaY < 0 ? 0.25 : -0.25);
            }}
            onTouchStart={iniciarPinza}
            onTouchMove={moverPinza}
            onTouchEnd={() => { distanciaPinza.current = 0; }}
          >
            <ImagenPublicacion
              className="imagen__ampliada"
              url={imagenAmpliada.url}
              alt="Imagen ampliada de la publicación"
              style={{ transform: `scale(${zoomImagen})` }}
            />
          </div>
        </div>
      )}

      {confirmacionBorrado && (
        <div
          className="publicacion__confirmacion-fondo"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !borrandoPublicacion) {
              setConfirmacionBorrado(null);
              setErrorBorrado('');
            }
          }}
        >
          <section
            className="publicacion__confirmacion"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirmar-borrado-titulo"
            aria-describedby="confirmar-borrado-descripcion"
          >
            <h2 id="confirmar-borrado-titulo">
              {confirmacionBorrado.tipo === 'permanente'
                ? 'Borrar publicación permanentemente'
                : 'Dar de baja la publicación'}
            </h2>
            <p id="confirmar-borrado-descripcion">
              {confirmacionBorrado.tipo === 'permanente'
                ? 'Esta acción es irreversible. Se eliminarán la publicación, sus comentarios, reacciones e imágenes de forma definitiva.'
                : 'La publicación dejará de aparecer en el feed, pero se conservará en el historial administrativo.'}
            </p>
            {errorBorrado && <p className="publicacion__error" role="alert">{errorBorrado}</p>}
            <div className="publicacion__confirmacion-acciones">
              <button
                type="button"
                className="publicacion__cancelar"
                disabled={borrandoPublicacion}
                onClick={() => {
                  setConfirmacionBorrado(null);
                  setErrorBorrado('');
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                className={`publicacion__confirmar ${confirmacionBorrado.tipo === 'permanente' ? 'publicacion__confirmar--peligro' : ''}`}
                disabled={borrandoPublicacion}
                onClick={confirmarBorradoPublicacion}
              >
                {borrandoPublicacion
                  ? 'Eliminando…'
                  : (confirmacionBorrado.tipo === 'permanente' ? 'Borrar permanentemente' : 'Dar de baja')}
              </button>
            </div>
          </section>
        </div>
      )}

      {publicacionAbierta && (
        <div className="publicacion__fondo" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) cerrarPublicacion();
        }}>
          <section className="publicacion__modal" role="dialog" aria-modal="true" aria-labelledby="publicacion-titulo">
            <header className="publicacion__encabezado">
              <h2 id="publicacion-titulo">
                {publicacionEditando ? 'Editar publicación' : 'Crear publicación'}
              </h2>
              <button type="button" className="publicacion__cerrar" onClick={cerrarPublicacion} aria-label="Cerrar">
                ×
              </button>
            </header>
            <form className="publicacion__formulario" onSubmit={publicar}>
              {grupoSeleccionado && (
                <p className="feed__grupo-privado">
                  Esta publicación solo será visible para integrantes de {grupoSeleccionado.nombre}.
                </p>
              )}
              <label htmlFor="publicacion-texto">Texto *</label>
              <textarea
                id="publicacion-texto"
                value={textoPublicacion}
                onChange={(event) => cambiarTextoPublicacion(event.target.value)}
                maxLength={5000}
                rows={5}
                required
                placeholder="¿Qué querés compartir?"
              />

              <label htmlFor="publicacion-disciplina">Disciplina *</label>
              <select
                id="publicacion-disciplina"
                value={disciplinaPublicacion}
                onChange={(event) => setDisciplinaPublicacion(event.target.value)}
                required
              >
                <option value="">Seleccionar disciplina</option>
                {disciplinasApi.map((disciplina) => (
                  <option key={disciplina.id} value={disciplina.id}>{disciplina.nombre}</option>
                ))}
              </select>

              <label htmlFor="publicacion-enlace">Enlace</label>
              <input
                id="publicacion-enlace"
                type="url"
                value={enlacePublicacion}
                onChange={(event) => setEnlacePublicacion(event.target.value)}
                placeholder="https://..."
                maxLength={500}
              />

              <label htmlFor="publicacion-imagenes">Imágenes</label>
              {publicacionEditando && imagenesExistentes.length > 0 && (
                <div className="publicacion__imagenes-actuales">
                  {imagenesExistentes.map((imagen) => {
                    const marcadaParaEliminar = imagenesEliminar.includes(imagen.id);
                    return (
                      <div
                        key={imagen.id}
                        className={`publicacion__imagen-actual ${marcadaParaEliminar ? 'publicacion__imagen-actual--quitada' : ''}`}
                      >
                        <ImagenPublicacion url={imagen.url} alt="" />
                        <button
                          type="button"
                          onClick={() => setImagenesEliminar((ids) => (
                            marcadaParaEliminar
                              ? ids.filter((id) => id !== imagen.id)
                              : [...ids, imagen.id]
                          ))}
                        >
                          {marcadaParaEliminar ? 'Conservar' : 'Quitar'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
              <input
                id="publicacion-imagenes"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                onChange={(event) => {
                  const disponibles = 10 - imagenesExistentes.length + imagenesEliminar.length;
                  setImagenesPublicacion(Array.from(event.target.files).slice(0, disponibles));
                }}
              />
              {imagenesPublicacion.length > 0 && (
                <p className="publicacion__archivos">
                  {imagenesPublicacion.length} {imagenesPublicacion.length === 1 ? 'imagen seleccionada' : 'imágenes seleccionadas'}
                </p>
              )}

              {palabrasInapropiadas.length > 0 && (
                <div className="publicacion__advertencia" role="alert">
                  <strong>Tu publicación contiene palabras no permitidas:</strong>{' '}
                  {palabrasInapropiadas.join(', ')}.
                  <br />
                  Modificá el texto para poder publicar.
                </div>
              )}
              {errorPublicacion && <p className="publicacion__error" role="alert">{errorPublicacion}</p>}
              <button
                type="submit"
                className="publicacion__guardar"
                disabled={guardandoPublicacion || textoBloqueado}
              >
                {guardandoPublicacion
                  ? (publicacionEditando ? 'Guardando…' : 'Publicando…')
                  : (publicacionEditando ? 'Guardar cambios' : 'Publicar')}
              </button>
            </form>
          </section>
        </div>
      )}

      {aviso && (
        <p className="feed__aviso" role="status">
          {aviso}
        </p>
      )}

      {/* Menú inferior (solo en el celular) */}
      <nav className="feed__menu" aria-label="Navegación principal">
        <button type="button" className="feed__menu-item feed__menu-item--activo" aria-current="page">
          <Icono nombre="inicio" relleno />
          Inicio
        </button>
        <button type="button" className="feed__menu-item" onClick={proximamente}>
          <Icono nombre="buscar" />
          Buscar
        </button>
        <button type="button" className="feed__publicar" aria-label="Nueva publicación" onClick={abrirPublicacion}>
          <Icono nombre="mas" tamano={28} />
        </button>
        <button type="button" className="feed__menu-item" onClick={proximamente}>
          <Icono nombre="campana" />
          Comunicados
        </button>
        <button
          type="button"
          className="feed__menu-item"
          onClick={() => setPerfilAbierto(true)}
          aria-expanded={perfilAbierto}
        >
          <Icono nombre="perfil" />
          Perfil
        </button>
      </nav>

      {/* Mi cuenta: hoja inferior en el celular, menú desplegable en la web */}
      {perfilAbierto && (
        <div className="feed__fondo" onClick={() => setPerfilAbierto(false)}>
          <section
            className="feed__hoja"
            role="dialog"
            aria-modal="true"
            aria-label="Mi cuenta"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="feed__avatar feed__avatar--grande" aria-hidden="true">
              {iniciales(nombreCompleto)}
            </div>
            <p className="feed__hoja-nombre">{nombreCompleto}</p>
            <p className="feed__hace">{usuario.email}</p>
            <span className="feed__rol">{rol}</span>

            {esTrabajador(usuario.rol) && (
              <>
                <button
                  type="button"
                  className="feed__salir"
                  onClick={() => navigate('/administracion/usuarios')}
                >
                  <Icono nombre="perfil" tamano={20} />
                  Usuarios
                </button>
                <button
                  type="button"
                  className="feed__salir"
                  onClick={() => navigate('/administracion/usuarios/nuevo')}
                >
                  <Icono nombre="mas" tamano={20} />
                  Crear usuario
                </button>
                <button
                  type="button"
                  className="feed__salir"
                  onClick={() => navigate('/administracion/turnos')}
                >
                  <Icono nombre="reloj" tamano={20} />
                  Turnos
                </button>
              </>
            )}
            {/* Grupos: todos (los estudiantes ven los suyos) */}
            <button
              type="button"
              className="feed__salir"
              onClick={() => navigate('/administracion/grupos')}
            >
              <Icono nombre="perfil" tamano={20} />
              Grupos
            </button>
            {esAdministrador(usuario.rol) && (
              <button
                type="button"
                className="feed__salir"
                onClick={() => navigate('/administracion/palabras')}
              >
                <Icono nombre="megafono" tamano={20} />
                Palabras inapropiadas
              </button>
            )}

            <button
              type="button"
              className="feed__salir"
              onClick={handleLogout}
              disabled={saliendo}
            >
              <Icono nombre="salir" tamano={20} />
              {saliendo ? 'Cerrando sesión…' : 'Cerrar sesión'}
            </button>
            <button type="button" className="feed__cerrar" onClick={() => setPerfilAbierto(false)}>
              Volver al inicio
            </button>
          </section>
        </div>
      )}
    </div>
  );
}

export default Inicio;
