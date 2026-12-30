import api from './api';
import { pedirTodasLasPaginas } from '../utils/pedirTodasLasPaginas';

export async function listarGrupos(params = {}) {
  const respuesta = await api.get('/api/v1/grupos', { params });
  return respuesta.data;
}

export async function listarMisGrupos() {
  const respuesta = await api.get('/api/v1/grupos/mis-grupos');
  return respuesta.data;
}

export async function obtenerGrupo(id) {
  const respuesta = await api.get(`/api/v1/grupos/${id}`);
  return respuesta.data;
}

export async function listarUsuariosDisponibles(buscar = '') {
  const respuesta = await api.get('/api/v1/grupos/usuarios-disponibles', {
    params: buscar ? { buscar } : {},
  });
  return respuesta.data;
}

export async function crearGrupo(datos) {
  const respuesta = await api.post('/api/v1/grupos', datos);
  return respuesta.data;
}

export async function editarGrupo(id, datos) {
  const respuesta = await api.put(`/api/v1/grupos/${id}`, datos);
  return respuesta.data;
}

export async function borrarGrupo(id) {
  await api.delete(`/api/v1/grupos/${id}`);
}

export async function previsualizarImportacionGrupos(archivo, operacion = 'agregar') {
  const formulario = new FormData();
  formulario.append('archivo', archivo);
  const respuesta = await api.post('/api/v1/grupos/importar/previsualizar', formulario, {
    params: { operacion },
  });
  return respuesta.data.preview;
}

export async function importarGrupos(archivo, operacion = 'agregar') {
  const formulario = new FormData();
  formulario.append('archivo', archivo);
  const respuesta = await api.post('/api/v1/grupos/importar', formulario, {
    params: { operacion },
  });
  return respuesta.data.importacion;
}

// CU18: en los grupos de turno solo se cambian los responsables.
export async function editarResponsablesGrupo(id, responsables) {
  const respuesta = await api.put(`/api/v1/grupos/${id}/responsables`, { responsables });
  return respuesta.data;
}

// Pantalla de detalle: { grupo, personas }, con todas las personas del grupo
// (primero los responsables).
export async function listarPersonasGrupo(id) {
  const paginas = await pedirTodasLasPaginas(async (pagina) => {
    const respuesta = await api.get(`/api/v1/grupos/${id}/personas`, { params: { pagina, limite: 100 } });
    return respuesta.data;
  });
  return { grupo: paginas[0].grupo, personas: paginas.flatMap((pagina) => pagina.personas) };
}
