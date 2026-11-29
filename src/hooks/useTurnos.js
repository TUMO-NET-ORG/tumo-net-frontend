import { useEffect, useState } from 'react';
import { listarTurnos } from '../services/turnosService.js';

// Carga los turnos disponibles (GET /turnos es público: lo usa también el registro).
export function useTurnos() {
  const [turnos, setTurnos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelado = false;
    listarTurnos()
      .then((datos) => { if (!cancelado) setTurnos(datos.turnos); })
      .catch(() => { if (!cancelado) setError('No se pudieron cargar los turnos'); })
      .finally(() => { if (!cancelado) setCargando(false); });
    return () => { cancelado = true; };
  }, []);

  return { turnos, cargando, error };
}
