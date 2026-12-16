import { useState } from 'react';
import { nombreRol } from '../data/roles';

const POR_PAGINA = 20;

// Personas de un grupo (o para agregar a un grupo), de a 20 por página.
// `acciones(persona)` devuelve el contenido de la última columna: los botones de cada
// fila o, si se indica `encabezado`, el dato que corresponda.
function TablaPersonas({ personas, acciones, encabezado, conTurno = true }) {
  const [pagina, setPagina] = useState(1);
  const totalPaginas = Math.max(Math.ceil(personas.length / POR_PAGINA), 1);
  // Al agregar o quitar personas la última página puede dejar de existir.
  const actual = Math.min(pagina, totalPaginas);
  const visibles = personas.slice((actual - 1) * POR_PAGINA, actual * POR_PAGINA);

  return (
    <>
      <div className="grupos__tabla-contenedor">
        <table className="grupos__tabla gestion-grupo__tabla">
          <thead>
            <tr>
              <th>Persona</th><th>Rol</th>{conTurno && <th>Turno</th>}
              <th>{encabezado ?? <span className="sr-only">Acciones</span>}</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((persona) => (
              <tr key={persona.id}>
                <td>
                  <strong>{persona.nombre} {persona.apellido}</strong>
                  {persona.email && <small className="grupos__email">{persona.email}</small>}
                </td>
                <td>{nombreRol(persona.rol)}</td>
                {conTurno && <td>{persona.turnos?.length ? persona.turnos.join(', ') : '—'}</td>}
                <td><div className="grupos__acciones gestion-grupo__acciones">{acciones(persona)}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalPaginas > 1 && (
        <div className="grupos__paginacion">
          <span>Página {actual} de {totalPaginas}</span>
          <div>
            <button type="button" disabled={actual <= 1} onClick={() => setPagina(actual - 1)}>Anterior</button>
            <button type="button" disabled={actual >= totalPaginas} onClick={() => setPagina(actual + 1)}>Siguiente</button>
          </div>
        </div>
      )}
    </>
  );
}

export default TablaPersonas;
