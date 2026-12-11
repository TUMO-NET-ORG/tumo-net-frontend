export const REACCIONES = [
  { tipo: 'recomendar', nombre: 'Recomendar', imagen: '/recursos/reacciones/recomendar.svg' },
  { tipo: 'celebrar', nombre: 'Celebrar', imagen: '/recursos/reacciones/celebrar.svg' },
  { tipo: 'apoyar', nombre: 'Apoyar', imagen: '/recursos/reacciones/apoyar.svg' },
  { tipo: 'encantar', nombre: 'Encantar', imagen: '/recursos/reacciones/encantar.svg' },
  { tipo: 'interesar', nombre: 'Interesar', imagen: '/recursos/reacciones/interesar.svg' },
];

export function obtenerReaccion(tipo) {
  return REACCIONES.find((reaccion) => reaccion.tipo === tipo) || REACCIONES[0];
}
