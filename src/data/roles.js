// Roles y jerarquía. Tiene que coincidir con el backend (src/server/v1/utils/roles.js).
// El backend es el que hace cumplir los permisos; acá solo se usan para mostrar u
// ocultar opciones.
export const ROLES = [
  ['superadmin', 'Superadmin'],
  ['administrador', 'Administrador'],
  ['staff', 'Staff'],
  ['tutor', 'Tutor'],
  ['lider_taller', 'Líder de taller'],
  ['estudiante', 'Estudiante'],
];

// Jerarquía por niveles (0 es el más alto). Staff, tutor y líder de taller están
// en el mismo nivel.
const NIVELES = {
  superadmin: 0,
  administrador: 1,
  staff: 2,
  tutor: 2,
  lider_taller: 2,
  estudiante: 3,
};

const CODIGOS = ROLES.map(([codigo]) => codigo);

// Todos menos el estudiante: ven usuarios y todos los grupos.
export const ROLES_TRABAJADORES = CODIGOS.filter((rol) => rol !== 'estudiante');

// Editan datos y restablecen la contraseña de otros trabajadores, y gestionan
// cualquier grupo.
export const ROLES_ADMINISTRADORES = ['superadmin', 'administrador'];

// Crean y editan estudiantes (datos, turno, estado, contraseña). Staff y líder de
// taller solo los ven.
export const ROLES_GESTION_ESTUDIANTES = ['superadmin', 'administrador', 'tutor'];

// Responsables automáticos de todos los grupos de turno (CU18).
export const ROLES_RESPONSABLES_DE_TURNO = ['tutor', 'lider_taller'];

// Dan de alta turnos (CU18). Tiene que coincidir con turno.routes.js del backend.
export const ROLES_ALTA_TURNOS = ['superadmin', 'administrador'];

export function nombreRol(rol) {
  return ROLES.find(([codigo]) => codigo === rol)?.[1] || rol;
}

export function esTrabajador(rol) {
  return ROLES_TRABAJADORES.includes(rol);
}

// Administrador o superadmin: por ejemplo, gestionan las palabras inapropiadas (CU04).
export function esAdministrador(rol) {
  return ROLES_ADMINISTRADORES.includes(rol);
}

export function gestionaEstudiantes(rol) {
  return ROLES_GESTION_ESTUDIANTES.includes(rol);
}

// true si `rol` está al mismo nivel o por debajo de `tope`.
export function rolIgualOInferior(rol, tope) {
  if (!(rol in NIVELES) || !(tope in NIVELES)) return false;
  return NIVELES[rol] >= NIVELES[tope];
}

// Si `rolActor` puede gestionar a un usuario con `rolObjetivo` (rol, estado):
// rol de igual o menor nivel, y a los estudiantes solo quien gestiona estudiantes.
export function puedeGestionarUsuario(rolActor, rolObjetivo) {
  if (!rolIgualOInferior(rolObjetivo, rolActor)) return false;
  return rolObjetivo !== 'estudiante' || gestionaEstudiantes(rolActor);
}

// Roles del catálogo (los que trae el backend: [{ codigo, nombre }]) que
// `rolActor` puede asignar: los de igual o menor nivel (estudiante, solo quien
// gestiona estudiantes).
export function rolesAsignables(catalogo, rolActor) {
  return catalogo.filter((rol) => puedeGestionarUsuario(rolActor, rol.codigo));
}

// Datos personales, email, turno y contraseña: los de un estudiante, quien gestiona
// estudiantes; los de un trabajador, solo un administrador o superadmin.
export function puedeEditarDatos(rolActor, rolObjetivo) {
  if (!puedeGestionarUsuario(rolActor, rolObjetivo)) return false;
  return rolObjetivo === 'estudiante' || ROLES_ADMINISTRADORES.includes(rolActor);
}
