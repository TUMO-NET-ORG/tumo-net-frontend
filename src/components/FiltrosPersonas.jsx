import ChipsFiltros from './ChipsFiltros.jsx';
import FiltroTurnos from './FiltroTurnos.jsx';
import { nombreRol } from '../data/roles';
import { SIN_FILTROS } from '../utils/filtrarPersonas';

/* Filtros por texto, rol y turno para una lista de personas, con un chip por cada
 filtro activo. `valor` es { texto, rol, turnos } (turnos: ids; ver SIN_FILTROS).
 Sin la prop `turnos` no hay filtro por turno. */
function FiltrosPersonas({ valor, onChange, roles, turnos, placeholder = 'Nombre, apellido o email', autoFocus = false }) {
  const cambiar = (cambios) => onChange({ ...valor, ...cambios });
  const texto = valor.texto.trim();

  const chips = [
    texto && { clave: 'texto', etiqueta: `“${texto}”`, quitar: () => cambiar({ texto: '' }) },
    valor.rol && { clave: 'rol', etiqueta: nombreRol(valor.rol), quitar: () => cambiar({ rol: '' }) },
    ...(turnos ?? []).filter((turno) => valor.turnos.includes(turno.id)).map((turno) => ({
      clave: `turno-${turno.id}`,
      etiqueta: `Turno ${turno.referencia}`,
      quitar: () => cambiar({ turnos: valor.turnos.filter((id) => id !== turno.id) }),
    })),
  ].filter(Boolean);

  return (
    <>
      <div className={`administracion__filtros gestion-grupo__filtros${turnos ? ' gestion-grupo__filtros--turno' : ''}`}>
        <label>
          <span>Búsqueda</span>
          <input
            type="search"
            value={valor.texto}
            onChange={(event) => cambiar({ texto: event.target.value })}
            // Puede estar dentro de un formulario: Enter no tiene que enviarlo.
            onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }}
            placeholder={placeholder}
            autoFocus={autoFocus}
          />
        </label>
        <label>
          <span>Rol</span>
          <select value={valor.rol} onChange={(event) => cambiar({ rol: event.target.value })}>
            <option value="">Todos los roles</option>
            {roles.map((codigo) => <option key={codigo} value={codigo}>{nombreRol(codigo)}</option>)}
          </select>
        </label>
        {turnos && (
          <FiltroTurnos turnos={turnos} valor={valor.turnos} onChange={(elegidos) => cambiar({ turnos: elegidos })} />
        )}
      </div>

      <ChipsFiltros chips={chips} onLimpiar={() => onChange(SIN_FILTROS)} />
    </>
  );
}

export default FiltrosPersonas;
