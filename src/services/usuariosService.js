import api from './api';
import { pedirTodasLasPaginas } from '../utils/pedirTodasLasPaginas';

export async function registrar(datos) {
  const respuesta = await api.post('/api/v1/usuarios/alta', datos);
  return respuesta.data;
}

export async function crearUsuarioAdministrador(datos) {
  const respuesta = await api.post('/api/v1/usuarios', datos);
  return respuesta.data;
}

export async function solicitarCambioEmailAdministrador(id, email) {
  const respuesta = await api.post(`/api/v1/usuarios/${id}/cambio-email`, { email });
  return respuesta.data;
}

export async function listarUsuariosAdministracion(params = {}) {
  const respuesta = await api.get('/api/v1/usuarios', { params });
  return respuesta.data;
}

export async function listarCatalogosUsuario() {
  const respuesta = await api.get('/api/v1/usuarios/catalogos');
  return respuesta.data;
}

export async function obtenerUsuarioAdministracion(id) {
  const respuesta = await api.get(`/api/v1/usuarios/${id}`);
  return respuesta.data;
}

export async function editarUsuarioAdministracion(id, datos) {
  const respuesta = await api.patch(`/api/v1/usuarios/${id}`, datos);
  return respuesta.data;
}

export async function cambiarEstadoUsuarioAdministracion(id, estado) {
  const respuesta = await api.patch(`/api/v1/usuarios/${id}/estado`, { estado });
  return respuesta.data;
}

export async function restablecerPasswordUsuarioAdministracion(id) {
  const respuesta = await api.post(`/api/v1/usuarios/${id}/restablecer-password`);
  return respuesta.data;
}

export function verificarCodigo(email, codigo) {
  return api.post('/api/v1/auth/verify-email', { email, codigo });
}

export function reenviarCodigo(email) {
  return api.post('/api/v1/auth/resend-verification', { email });
}

// Todos los usuarios que cumplen los filtros (por defecto, todos menos los dados de
// baja), con su rol y las referencias de sus turnos.
export async function listarTodosLosUsuarios(filtros = {}) {
  const paginas = await pedirTodasLasPaginas(
    (pagina) => listarUsuariosAdministracion({ ...filtros, pagina, tamanioPagina: 100 }),
  );
  return paginas.flatMap((pagina) => pagina.usuarios);
}

// Descarga un CSV con los usuarios que cumplen los filtros del listado (solo
// administrador y superadmin).
export async function exportarUsuarios(filtros = {}) {
  const respuesta = await api.get('/api/v1/usuarios/exportar', { params: filtros, responseType: 'blob' });
  const url = URL.createObjectURL(respuesta.data);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `usuarios-${new Date().toLocaleDateString('sv-SE')}.csv`; // AAAA-MM-DD
  enlace.click();
  // El navegador necesita un momento para empezar la descarga.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
