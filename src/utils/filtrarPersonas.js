// Filtros de personas (ver FiltrosPersonas): crear, editar y ver el detalle de un grupo.

// Sin mayúsculas ni tildes, para que "perez" encuentre a "Pérez".
function normalizar(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export const SIN_FILTROS = { texto: '', rol: '', turnos: [] };

export function hayFiltros({ texto, rol, turnos }) {
  return Boolean(texto.trim() || rol || turnos.length);
}

/* Los filtros se combinan entre sí (tienen que cumplirse todos). Con varios turnos,
 alcanza con estar en uno. Los turnos del filtro son ids y los de cada persona,
 referencias ('G1', como las devuelve GET /usuarios): `catalogoTurnos` los relaciona. */
export function filtrarPersonas(personas, { texto, rol, turnos }, catalogoTurnos = []) {
  const buscado = normalizar(texto);
  const referencias = catalogoTurnos.filter((turno) => turnos.includes(turno.id)).map((turno) => turno.referencia);
  return personas.filter((persona) => {
    if (rol && persona.rol !== rol) return false;
    if (referencias.length > 0 && !persona.turnos?.some((turno) => referencias.includes(turno))) return false;
    if (!buscado) return true;
    return normalizar(`${persona.nombre} ${persona.apellido} ${persona.email ?? ''}`).includes(buscado);
  });
}
