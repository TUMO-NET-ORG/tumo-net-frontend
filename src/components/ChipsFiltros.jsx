import './ChipsFiltros.css';

// Un chip por cada filtro activo, con una X para quitarlo, y "Limpiar filtros".
// `chips` es [{ clave, etiqueta, quitar }]; sin chips no muestra nada.
function ChipsFiltros({ chips, onLimpiar }) {
  if (chips.length === 0) return null;
  return (
    <div className="chips-filtros" role="group" aria-label="Filtros activos">
      {chips.map((chip) => (
        <span key={chip.clave} className="chips-filtros__chip">
          {chip.etiqueta}
          <button type="button" className="chips-filtros__quitar" onClick={chip.quitar} aria-label={`Quitar filtro ${chip.etiqueta}`}>
            ×
          </button>
        </span>
      ))}
      <button type="button" className="chips-filtros__limpiar" onClick={onLimpiar}>Limpiar filtros</button>
    </div>
  );
}

export default ChipsFiltros;
