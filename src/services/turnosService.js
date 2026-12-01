import api from './api';

export async function listarTurnos() {
  const respuesta = await api.get('/api/v1/turnos');
  return respuesta.data;
}

export async function crearTurno(datos) {
  const respuesta = await api.post('/api/v1/turnos', datos);
  return respuesta.data;
}
