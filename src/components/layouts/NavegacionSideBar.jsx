import React, { useSyncExternalStore } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTickets } from '../../context/TicketsContext';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  contarTickets,
  contarEncuestasPendientes,
  encuestasDeUsuario,
} from '../../features/registro_seguimiento_tickets/servicioTickets';
import {
  obtenerSnapshotCatalogo,
  suscribirCatalogo,
} from '../../features/catalogo/servicioCatalogo';
import { obtenerUsuarios } from '../../features/auth/servicioAuth';

const ConteoMisTickets = ({ usuarioId }) => {
  const { tickets } = useTickets();
  const { total } = contarTickets(tickets, usuarioId);
  return <span className="nav-badge-conteo">{total}</span>;
};

// tipo "pendientes": encuestas por responder dentro del plazo. tipo "respondidas": respondidas del usuario.
const ConteoEncuestas = ({ usuarioId, tipo }) => {
  const { encuestas } = useTickets();
  const cantidad =
    tipo === 'pendientes'
      ? contarEncuestasPendientes(encuestas, usuarioId)
      : encuestasDeUsuario(encuestas, usuarioId, 'Respondida').length;
  return <span className="nav-badge-conteo">{cantidad}</span>;
};

const NavegacionSidebar = () => {
  const { usuario, cerrarSesion } = useAuth();
  const { tickets } = useTickets();
  const catalogo = useSyncExternalStore(suscribirCatalogo, obtenerSnapshotCatalogo);
  const navigate = useNavigate();

  if (!usuario) return null;

  const handleCerrarSesion = () => {
    cerrarSesion();
    navigate('/login');
  };

  // Contadores calculados desde datos reales para Supervisor
  const estadosEnCola = ['Abierto', 'Reabierto', 'En atención', 'En espera'];
  const conteoCola = tickets.filter((t) => estadosEnCola.includes(t.estado)).length;
  const conteoBandejas = tickets.filter(
    (t) => t.tecnicoAsignadoId && estadosEnCola.includes(t.estado)
  ).length;
  const conteoCategoriasActivas = catalogo.categorias.filter((c) => c.estado === 'Activa').length;
  const conteoAmbientes = catalogo.ambientes.length;
  const conteoUsuarios = obtenerUsuarios().length;

  // Contadores calculados desde datos reales para Técnico
  const ticketsTecnico = tickets.filter((t) => t.tecnicoAsignadoId === usuario.id);
  const conteoBandejaTecnico = ticketsTecnico.filter((t) =>
    estadosEnCola.includes(t.estado)
  ).length;
  const conteoEnAtencion = ticketsTecnico.filter((t) => t.estado === 'En atención').length;
  const conteoEnEspera = ticketsTecnico.filter((t) => t.estado === 'En espera').length;
  const conteoResueltos = ticketsTecnico.filter((t) =>
    ['Resuelto', 'Cerrado'].includes(t.estado)
  ).length;

  return (
    <aside className="layout-sidebar">
      <div>
        {/* ROL SUPERVISOR */}
        {usuario.rol === 'Supervisor' && (
          <nav>
            <div className="seccion-titulo">SUPERVISIÓN</div>
            <ul className="nav-lista">
              <li>
                <NavLink to="/supervisor/tablero" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Tablero</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/supervisor/cola" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Cola de atención</span>
                  <span className="nav-badge-conteo">{conteoCola}</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/supervisor/bandejas" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Bandejas de técnicos</span>
                  <span className="nav-badge-conteo">{conteoBandejas}</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/catalogo/categorias" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Categorías</span>
                  <span className="nav-badge-conteo">{conteoCategoriasActivas}</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/catalogo/ambientes" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Sedes y ambientes</span>
                  <span className="nav-badge-conteo">{conteoAmbientes}</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/catalogo/tecnicos" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Técnicos por categoría</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/supervisor/satisfaccion" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Satisfacción</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/supervisor/carga" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Carga por técnico</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/supervisor/usuarios" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Usuarios</span>
                  <span className="nav-badge-conteo">{conteoUsuarios}</span>
                </NavLink>
              </li>
            </ul>
          </nav>
        )}

        {/* ROL TÉCNICO */}
        {usuario.rol === 'Técnico' && (
          <nav>
            <div className="seccion-titulo">ATENCIÓN</div>
            <ul className="nav-lista">
              <li>
                <NavLink to="/tecnico/bandeja" end className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Mi bandeja</span>
                  <span className="nav-badge-conteo">{conteoBandejaTecnico}</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/tecnico/bandeja?estado=En%20atenci%C3%B3n" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>En atención</span>
                  <span className="nav-badge-conteo">{conteoEnAtencion}</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/tecnico/bandeja?estado=En%20espera" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>En espera</span>
                  <span className="nav-badge-conteo">{conteoEnEspera}</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/tecnico/bandeja?estado=Resuelto" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Resueltos</span>
                  <span className="nav-badge-conteo">{conteoResueltos}</span>
                </NavLink>
              </li>
            </ul>
          </nav>
        )}

        {/* ROL USUARIO */}
        {usuario.rol === 'Usuario' && (
          <nav>
            <div className="seccion-titulo">MIS SERVICIOS</div>
            <ul className="nav-lista">
              <li>
                <NavLink to="/inicio" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Inicio</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/nuevo-ticket" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Nuevo ticket</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/mis-tickets" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Mis tickets</span>
                  <ConteoMisTickets usuarioId={usuario.id} />
                </NavLink>
              </li>
              <li>
                <NavLink to="/encuestas/pendiente" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Encuesta pendiente</span>
                  <ConteoEncuestas usuarioId={usuario.id} tipo="pendientes" />
                </NavLink>
              </li>
              <li>
                <NavLink to="/encuestas" end className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
                  <span>Mis encuestas</span>
                  <ConteoEncuestas usuarioId={usuario.id} tipo="todas" />
                </NavLink>
              </li>
            </ul>
          </nav>
        )}
      </div>

      {/* SECCIÓN INFERIOR COMÚN */}
      <div className="layout-sidebar-inferior">
        <NavLink to="/mi-cuenta" className={({ isActive }) => `nav-item-link ${isActive ? 'activo' : ''}`}>
          <span>Mi cuenta</span>
        </NavLink>
        <button
          type="button"
          onClick={handleCerrarSesion}
          className="btn-cerrar-sesion-link"
          title="Cerrar sesión"
        >
          <span>Cerrar sesión</span>
          <span style={{ fontSize: '13px' }}>➔</span>
        </button>
      </div>
    </aside>
  );
};

export default NavegacionSidebar;
