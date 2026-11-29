import { useEffect, useRef, useState } from 'react';

// CU18: filtro del listado de usuarios. Desplegable con casillas: se pueden
// elegir ninguno (no filtra), uno o varios turnos. `valor` es un array de ids.
function FiltroTurnos({ turnos, valor, onChange }) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef(null);

  // Se cierra al hacer clic afuera o con Escape.
  useEffect(() => {
    if (!abierto) return undefined;
    function clicAfuera(event) {
      if (!contenedor.current?.contains(event.target)) setAbierto(false);
    }
    function escape(event) {
      if (event.key === 'Escape') setAbierto(false);
    }
    document.addEventListener('mousedown', clicAfuera);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', clicAfuera);
      document.removeEventListener('keydown', escape);
    };
  }, [abierto]);

  function alternar(turnoId) {
    onChange(valor.includes(turnoId)
      ? valor.filter((actual) => actual !== turnoId)
      : [...valor, turnoId]);
  }

  const resumen = valor.length === 0
    ? 'Todos los turnos'
    : turnos.filter((turno) => valor.includes(turno.id)).map((turno) => turno.referencia).join(', ');

  return (
    <div className="filtro-turnos" ref={contenedor}>
      <span id="filtro-turnos-etiqueta">Turno</span>
      <button
        type="button"
        className="filtro-turnos__boton"
        aria-haspopup="true"
        aria-expanded={abierto}
        aria-labelledby="filtro-turnos-etiqueta filtro-turnos-resumen"
        onClick={() => setAbierto((actual) => !actual)}
      >
        <span id="filtro-turnos-resumen" className="filtro-turnos__resumen">{resumen}</span>
        <span aria-hidden="true">▾</span>
      </button>

      {abierto && (
        <div className="filtro-turnos__panel" role="group" aria-label="Turnos">
          {turnos.length === 0 ? (
            <p className="filtro-turnos__vacio">Todavía no hay turnos.</p>
          ) : (
            turnos.map((turno) => (
              <label key={turno.id} className="filtro-turnos__opcion">
                <input
                  type="checkbox"
                  checked={valor.includes(turno.id)}
                  onChange={() => alternar(turno.id)}
                />
                <span><strong>{turno.referencia}</strong> {turno.nombre}</span>
              </label>
            ))
          )}
          {valor.length > 0 && (
            <button type="button" className="filtro-turnos__limpiar" onClick={() => onChange([])}>
              Ver todos los turnos
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default FiltroTurnos;
