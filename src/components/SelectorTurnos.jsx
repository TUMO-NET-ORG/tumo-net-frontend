// CU18: elegir turnos. Un estudiante tiene exactamente uno (desplegable). El modo
// `multiple` (casillas) queda para usos futuros: los trabajadores no tienen turno.
// `valor` es siempre un array de ids de turno.
function etiqueta(turno) {
  return `${turno.referencia} – ${turno.nombre}`;
}

function SelectorTurnos({ id = 'turnos', turnos, valor, onChange, multiple, disabled = false, requerido = false }) {
  if (turnos.length === 0) {
    return <p className="auth__ayuda">Todavía no hay turnos cargados.</p>;
  }

  if (!multiple) {
    return (
      <select
        id={id}
        className="auth__select"
        value={valor[0] ?? ''}
        onChange={(event) => onChange(event.target.value ? [Number(event.target.value)] : [])}
        disabled={disabled}
        required={requerido}
      >
        <option value="">Elegí un turno</option>
        {turnos.map((turno) => (
          <option key={turno.id} value={turno.id}>{etiqueta(turno)}</option>
        ))}
      </select>
    );
  }

  function alternar(turnoId) {
    onChange(valor.includes(turnoId)
      ? valor.filter((actual) => actual !== turnoId)
      : [...valor, turnoId]);
  }

  return (
    <div id={id} role="group">
      {turnos.map((turno) => (
        <label key={turno.id} className="auth__check">
          <input
            type="checkbox"
            checked={valor.includes(turno.id)}
            onChange={() => alternar(turno.id)}
            disabled={disabled}
          />
          {etiqueta(turno)}
        </label>
      ))}
    </div>
  );
}

export default SelectorTurnos;
