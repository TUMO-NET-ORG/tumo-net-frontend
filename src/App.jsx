import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthProvider.jsx';
import {
  RutaAdministrador,
  RutaGestionGrupos,
  RutaProtegida,
  RutaPublica,
  RutaSoloAdministradores,
} from './components/RutaProtegida.jsx';
import Login from './pages/Login.jsx';
import OlvideContrasena from './pages/OlvideContrasena.jsx';
import RecuperarContrasena from './pages/RecuperarContrasena.jsx';
import RegistroUsuario from './pages/RegistroUsuario.jsx';
import Inicio from './pages/Inicio.jsx';
import AltaUsuarioAdministrador from './pages/AltaUsuarioAdministrador.jsx';
import AdministrarUsuarios from './pages/AdministrarUsuarios.jsx';
import EditarUsuarioAdministrador from './pages/EditarUsuarioAdministrador.jsx';
import ConfirmarCambioEmail from './pages/ConfirmarCambioEmail.jsx';
import CambiarContrasena from './pages/CambiarContrasena.jsx';
import AdministrarGrupos from './pages/AdministrarGrupos.jsx';
import GestionarGrupo from './pages/GestionarGrupo.jsx';
import AdministrarPalabras from './pages/AdministrarPalabras.jsx';
import GestionarPalabra from './pages/GestionarPalabra.jsx';
import AdministrarTurnos from './pages/AdministrarTurnos.jsx';
import EditarTurno from './pages/EditarTurno.jsx';
import DetalleGrupo from './pages/DetalleGrupo.jsx';
import MisGrupos from './pages/MisGrupos.jsx';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<RutaPublica />}>
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<OlvideContrasena />} />
            <Route path="/alta" element={<RegistroUsuario />} />
          </Route>

          {/* Accesible con o sin sesión: se llega desde el enlace del mail */}
          <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />
          <Route path="/establecer-contrasena" element={<RecuperarContrasena />} />
          <Route path="/verificar-email" element={<ConfirmarCambioEmail />} />

          <Route element={<RutaProtegida />}>
            <Route path="/cambiar-contrasena" element={<CambiarContrasena />} />
            <Route path="/inicio" element={<Inicio />} />
            <Route path="/inicio/grupos/:id" element={<Inicio />} />

            {/* Grupos: todos ven el listado y el detalle (los estudiantes, solo sus
                grupos: lo filtra el backend). Crear y editar, solo los trabajadores. */}
            <Route path="/administracion/grupos" element={<AdministrarGrupos />} />
            <Route path="/administracion/grupos/:id" element={<DetalleGrupo />} />
            {/* Mis grupos: donde el usuario es responsable o integrante (sección de los trabajadores) */}
            <Route path="/mis-grupos" element={<MisGrupos />} />

            <Route element={<RutaGestionGrupos />}>
              <Route path="/administracion/grupos/nuevo" element={<GestionarGrupo />} />
              <Route path="/administracion/grupos/:id/editar" element={<GestionarGrupo />} />
              {/* Turnos (CU18): los ven todos los trabajadores; el alta se controla en la pantalla */}
              <Route path="/administracion/turnos" element={<AdministrarTurnos />} />
              <Route path="/administracion/turnos/:id/editar" element={<EditarTurno />} />
            </Route>

            <Route element={<RutaSoloAdministradores />}>
              <Route path="/administracion/palabras" element={<AdministrarPalabras />} />
              <Route path="/administracion/palabras/nueva" element={<GestionarPalabra />} />
              <Route path="/administracion/palabras/:id/editar" element={<GestionarPalabra />} />
            </Route>

            <Route element={<RutaAdministrador />}>
              <Route
                path="/administracion/usuarios"
                element={<AdministrarUsuarios />}
              />
              <Route
                path="/administracion/usuarios/nuevo"
                element={<AltaUsuarioAdministrador />}
              />
              <Route
                path="/administracion/usuarios/:id/editar"
                element={<EditarUsuarioAdministrador />}
              />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/inicio" replace />} />
          <Route path="*" element={<Navigate to="/inicio" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
