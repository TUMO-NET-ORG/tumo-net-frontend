import api from './api';

// CU04: lista de palabras inapropiadas (solo administrador o superadmin).
const URL = '/api/v1/palabras-inapropiadas';

export async function listarPalabras(params = {}) {
  const respuesta = await api.get(URL, { params });
  return respuesta.data;
}

export async function obtenerPalabra(id) {
  const respuesta = await api.get(`${URL}/${id}`);
  return respuesta.data;
}

export async function crearPalabra(palabra) {
  const respuesta = await api.post(URL, { palabra });
  return respuesta.data;
}

export async function editarPalabra(id, palabra) {
  const respuesta = await api.put(`${URL}/${id}`, { palabra });
  return respuesta.data;
}

export async function eliminarPalabra(id) {
  await api.delete(`${URL}/${id}`);
}

export async function importarPalabras(archivo) {
  const formulario = new FormData();
  formulario.append('archivo', archivo);
  const respuesta = await api.post(`${URL}/importar`, formulario);
  return respuesta.data.importacion;
}

// Cualquier usuario: devuelve las palabras inapropiadas que tiene el texto.
export async function verificarTexto(texto) {
  const respuesta = await api.post(`${URL}/verificar`, { texto });
  return respuesta.data.palabrasDetectadas;
}
