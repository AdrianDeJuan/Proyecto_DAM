import { useEffect, useState } from 'react';
import {
  NavLink,
  Outlet,
  useNavigate
} from 'react-router-dom';
import { useAppContext } from '../context/AppContext.jsx';
import { ROUTES } from '../routes/paths.js';

function getProfileInitials(name) {
  const nameParts = String(name || '').trim().split(/\s+/).filter(Boolean);

  if (nameParts.length === 0) return 'A';

  const firstInitial = nameParts[0].charAt(0);
  const firstSurnameInitial = nameParts.length > 1
    ? nameParts[1].charAt(0)
    : '';

  return `${firstInitial}${firstSurnameInitial}`.toLocaleUpperCase('es-ES');
}

export default function Layout() {
  const navigate = useNavigate();
  const {
    currentUser,
    logout
  } = useAppContext();

  const [loggingOut, setLoggingOut] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const profileName = currentUser?.profile?.name;
  const avatarUrl = currentUser?.profile?.avatar?.url || '';
  const displayName = profileName || currentUser?.email || 'Administrador';
  const profileInitials = getProfileInitials(profileName || '');

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  async function handleLogout() {
    setLoggingOut(true);

    const result = await logout();

    navigate('/login', {
      replace: true,
      state: result.revoked
        ? { notice: 'Has cerrado sesión correctamente.' }
        : {
            warning: 'Se ha cerrado la sesión en este navegador, pero no se pudo confirmar la revocación en el servidor.'
          }
    });
  }

  return (
    <div className="app-shell">
      <header className="topbar admin-topbar">
        <div className="container nav-wrap">
          <NavLink
            to={ROUTES.adminProducts}
            className="brand"
          >
            <span className="brand-mark">R</span>

            <span className="brand-copy">
              <strong>ReVendia</strong>
              <small>Panel de administración</small>
            </span>
          </NavLink>

          <nav
            className="nav-links"
            aria-label="Navegación principal"
          >
            <NavLink to={ROUTES.adminProducts}>Productos</NavLink>
            <NavLink to={ROUTES.home}>Tienda</NavLink>

            <details className="admin-nav-menu">
              <summary>Entidades <span aria-hidden="true">⌄</span></summary>

              <div className="admin-nav-menu-items">
                <NavLink to={ROUTES.adminCategories}>Categorías</NavLink>
                <NavLink to={ROUTES.adminLocations}>Ubicaciones</NavLink>
                <NavLink to={ROUTES.adminRoles}>Roles</NavLink>
                <NavLink to={ROUTES.adminUsers}>Usuarios</NavLink>
                <NavLink to={ROUTES.adminSellers}>Vendedores</NavLink>
                <NavLink to={ROUTES.adminVariants}>Variantes</NavLink>
              </div>
            </details>

            <NavLink to={ROUTES.products}>Catálogo</NavLink>

            <NavLink
              to={ROUTES.productNew}
              className="button button-small"
            >
              ＋ Nuevo producto
            </NavLink>
          </nav>

          <div className="admin-session">
            <NavLink
              to={ROUTES.profile}
              className="admin-profile-trigger"
              aria-label={`Ver perfil de ${displayName}`}
              title="Ver mi perfil"
            >
              <span className="admin-profile-avatar" aria-hidden="true">
                {avatarUrl && !avatarFailed ? (
                  <img
                    src={avatarUrl}
                    alt=""
                    onError={() => setAvatarFailed(true)}
                  />
                ) : profileInitials}
              </span>
              <span className="admin-session-user">{displayName}</span>
              <span className="admin-profile-label">Perfil</span>
            </NavLink>

            <button
              type="button"
              className="button button-small button-ghost admin-logout-button"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? 'Saliendo…' : 'Cerrar sesión'}
            </button>
          </div>
        </div>
      </header>

      <main className="container main-content">
        <Outlet />
      </main>
    </div>
  );
}
