import api from './api';

export async function listarDisciplinasPublicacion() {
  const respuesta = await api.get('/api/v1/publicaciones/disciplinas');
  return respuesta.data;
}

export async function listarPublicaciones(params = {}) {
  const respuesta = await api.get('/api/v1/publicaciones', { params });
  return respuesta.data;
}

export async function obtenerImagenPublicacion(url) {
  const respuesta = await api.get(url, { responseType: 'blob' });
  return respuesta;
}

export async function listarComentariosPublicacion(publicacionId) {
  const respuesta = await api.get(`/api/v1/publicaciones/${publicacionId}/comentarios`);
  return respuesta.data;
}

export async function listarReaccionesPublicacion(publicacionId) {
  const respuesta = await api.get(`/api/v1/publicaciones/${publicacionId}/reacciones`);
  return respuesta.data;
}

export async function listarReaccionesComentarioPublicacion(publicacionId, comentarioId) {
  const respuesta = await api.get(
    `/api/v1/publicaciones/${publicacionId}/comentarios/${comentarioId}/reacciones`,
  );
  return respuesta.data;
}

export async function crearComentarioPublicacion(publicacionId, texto) {
  const respuesta = await api.post(`/api/v1/publicaciones/${publicacionId}/comentarios`, { texto });
  return respuesta.data;
}

export async function reaccionarPublicacion(publicacionId, tipo) {
  const respuesta = await api.post(`/api/v1/publicaciones/${publicacionId}/reacciones`, { tipo });
  return respuesta.data;
}

export async function reaccionarComentarioPublicacion(publicacionId, comentarioId, tipo) {
  const respuesta = await api.post(
    `/api/v1/publicaciones/${publicacionId}/comentarios/${comentarioId}/reacciones`,
    { tipo },
  );
  return respuesta.data;
}

export async function editarComentarioPublicacion(publicacionId, comentarioId, texto) {
  const respuesta = await api.put(
    `/api/v1/publicaciones/${publicacionId}/comentarios/${comentarioId}`,
    { texto },
  );
  return respuesta.data;
}

export async function darDeBajaComentarioPublicacion(publicacionId, comentarioId) {
  await api.delete(`/api/v1/publicaciones/${publicacionId}/comentarios/${comentarioId}`);
}

export async function borrarComentarioPermanentementePublicacion(publicacionId, comentarioId) {
  await api.delete(
    `/api/v1/publicaciones/${publicacionId}/comentarios/${comentarioId}/permanente`,
  );
}

export async function crearPublicacion({ texto, enlaceUrl, disciplinaId, imagenes, grupoId }) {
  const formData = new FormData();
  formData.append('texto', texto);
  formData.append('disciplina_id', String(disciplinaId));
  if (grupoId) formData.append('grupo_id', String(grupoId));
  if (enlaceUrl) formData.append('enlace_url', enlaceUrl);
  for (const imagen of imagenes) formData.append('imagenes', imagen);

  const respuesta = await api.post('/api/v1/publicaciones', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return respuesta.data;
}

export async function editarPublicacion(id, {
  texto,
  enlaceUrl,
  disciplinaId,
  imagenes,
  imagenesEliminar,
}) {
  const formData = new FormData();
  formData.append('texto', texto);
  formData.append('disciplina_id', String(disciplinaId));
  formData.append('enlace_url', enlaceUrl || '');
  formData.append('imagenes_eliminar', JSON.stringify(imagenesEliminar));
  for (const imagen of imagenes) formData.append('imagenes', imagen);

  const respuesta = await api.put(`/api/v1/publicaciones/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return respuesta.data;
}

export async function darDeBajaPublicacion(id) {
  await api.delete(`/api/v1/publicaciones/${id}`);
}

export async function borrarPermanentementePublicacion(id) {
  const respuesta = await api.delete(`/api/v1/publicaciones/${id}/permanente`);
  return respuesta.data;
}
