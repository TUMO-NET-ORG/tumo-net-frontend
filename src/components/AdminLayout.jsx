import MarcoApp from './MarcoApp.jsx';
import '../pages/auth.css';
import './AdminLayout.css';

// Marco de las pantallas de administración (usuarios, grupos, palabras, turnos):
// usa el mismo marco que el inicio (barra superior y menú lateral).
// Con `formulario`, el contenido va en una tarjeta de formulario
// (alta y edición); con `amplio`, la tarjeta es más ancha.
function AdminLayout({ children, formulario = false, amplio = false }) {
  return (
    <MarcoApp>
      {formulario ? (
        <main className={`admin__tarjeta ${amplio ? 'admin__tarjeta--amplia' : ''}`}>
          {children}
        </main>
      ) : (
        children
      )}
    </MarcoApp>
  );
}

export default AdminLayout;
