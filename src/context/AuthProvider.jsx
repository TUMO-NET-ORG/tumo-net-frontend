import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authContext';
import {
  login as loginApi,
  logout as logoutApi,
  obtenerSesion,
} from '../services/authService';
import {
  EVENTO_SESION_EXPIRADA,
  borrarSesionGuardada,
  guardarSesion,
  obtenerToken,
} from '../services/sesion';
import { listarCatalogosUsuario } from '../services/usuariosService';
import { esTrabajador } from '../data/roles';

// Constante para no crear un objeto nuevo en cada render.
const SIN_CATALOGOS = { rol: null, roles: [], estados: [] };

// Mantiene la sesión del usuario (RF7: sin sesión no se ve contenido).
// Al cargar la app valida el token guardado contra GET /auth/me.
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(() => Boolean(obtenerToken()));
  const [catalogos, setCatalogos] = useState(SIN_CATALOGOS);

  // Los catálogos los usan las pantallas de administración, que ven todos los
  // trabajadores. Solo valen para el rol con el que se pidieron.
  const rolCatalogos = esTrabajador(usuario?.rol) ? usuario.rol : null;
  const { roles, estados } = catalogos.rol === rolCatalogos ? catalogos : SIN_CATALOGOS;
  const cargandoCatalogos = rolCatalogos !== null && catalogos.rol !== rolCatalogos;

  useEffect(() => {
    if (!obtenerToken()) {
      return;
    }

    let cancelado = false;
    obtenerSesion()
      .then((datos) => {
        if (!cancelado) setUsuario(datos.usuario);
      })
      .catch(() => {
        borrarSesionGuardada();
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    const alExpirar = () => setUsuario(null);
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
  }, []);

  useEffect(() => {
    if (!rolCatalogos) return;

    let cancelado = false;
    listarCatalogosUsuario()
      .then((datos) => {
        if (!cancelado) {
          setCatalogos({ rol: rolCatalogos, roles: datos.roles, estados: datos.estados });
        }
      })
      .catch(() => {
        if (!cancelado) setCatalogos({ ...SIN_CATALOGOS, rol: rolCatalogos });
      });
    return () => { cancelado = true; };
  }, [rolCatalogos]);

  const login = useCallback(async (email, password) => {
    const datos = await loginApi(email, password);
    guardarSesion(datos.token, datos.usuario);
    setUsuario(datos.usuario);
    return datos.usuario;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      // Aunque falle el aviso al servidor, la sesión local se cierra igual.
    }
    borrarSesionGuardada();
    setUsuario(null);
  }, []);

  const actualizarSesion = useCallback((token, datosUsuario) => {
    guardarSesion(token, datosUsuario);
    setUsuario(datosUsuario);
  }, []);

  const valor = useMemo(
    () => ({
      usuario,
      cargando,
      autenticado: Boolean(usuario),
      login,
      logout,
      actualizarSesion,
      roles,
      estados,
      cargandoCatalogos,
    }),
    [usuario, cargando, login, logout, actualizarSesion, roles, estados, cargandoCatalogos],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
