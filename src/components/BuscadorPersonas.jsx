import { useState } from 'react';
import FiltrosPersonas from './FiltrosPersonas.jsx';
import TablaPersonas from './TablaPersonas.jsx';
import { SIN_FILTROS, filtrarPersonas, hayFiltros } from '../utils/filtrarPersonas';

/* Buscador para agregar personas a un grupo, dentro de la misma pantalla.
 - candidatos: quienes pueden ocupar ese lugar, estén o no en el grupo.
 - idsEnGrupo: quienes ya están (no se ofrecen).
 - roles: códigos de rol para el filtro.
 - turnos: turnos para filtrar; sin esta prop no hay filtro por turno.
 - onAgregar: recibe un array de ids. */
function BuscadorPersonas({ id, candidatos, idsEnGrupo, roles, turnos, onAgregar }) {
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const filtrado = hayFiltros(filtros);
  const coincidencias = filtrarPersonas(candidatos, filtros, turnos);
  const resultados = coincidencias.filter((persona) => !idsEnGrupo.includes(persona.id));

  return (
    <div id={id} className="gestion-grupo__buscador">
      <FiltrosPersonas valor={filtros} onChange={setFiltros} roles={roles} turnos={turnos} autoFocus />

      <div className="gestion-grupo__conteo">
        <p role="status">
          {resultados.length === 1 ? '1 resultado' : `${resultados.length} resultados`}
        </p>
        {/* Solo con algún filtro, para no agregar a todo el mundo por error */}
        {filtrado && resultados.length > 1 && (
          <button type="button" className="grupos__editar" onClick={() => onAgregar(resultados.map((persona) => persona.id))}>
            Agregar los {resultados.length} resultados
          </button>
        )}
      </div>

      {resultados.length > 0 ? (
        <TablaPersonas
          // Al cambiar un filtro se vuelve a la primera página.
          key={JSON.stringify(filtros)}
          personas={resultados}
          acciones={(persona) => (
            <button
              type="button"
              className="grupos__editar"
              onClick={() => onAgregar([persona.id])}
              aria-label={`Agregar a ${persona.nombre} ${persona.apellido}`}
            >
              Agregar
            </button>
          )}
        />
      ) : (
        <p className="grupos__estado">
          {coincidencias.length > 0
            ? 'Todas las personas que coinciden ya están en el grupo.'
            : filtrado
              ? 'Ninguna persona coincide con los filtros. Probá quitando alguno.'
              : 'No hay personas para agregar.'}
        </p>
      )}
    </div>
  );
}

export default BuscadorPersonas;
