import api from './api';

export async function listarTurnos() {
  const respuesta = await api.get('/api/v1/turnos');
  return respuesta.data;
}

export async function crearTurno(datos) {
  const respuesta = await api.post('/api/v1/turnos', datos);
  return respuesta.data;
}

// Gestión de turnos (solo superadmin): detalle con los responsables de su grupo.
export async function obtenerTurno(id) {
  const respuesta = await api.get(`/api/v1/turnos/${id}`);
  return respuesta.data;
}

// cambios: { referencia?, nombre?, responsables? (ids de trabajadores) }
export async function editarTurno(id, cambios) {
  const respuesta = await api.patch(`/api/v1/turnos/${id}`, cambios);
  return respuesta.data;
}

export async function eliminarTurno(id) {
  await api.delete(`/api/v1/turnos/${id}`);
}
