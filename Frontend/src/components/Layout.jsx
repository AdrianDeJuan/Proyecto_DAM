import { useState } from 'react';
import {
  NavLink,
  Outlet,
  useNavigate
} from 'react-router-dom';
import { useAppContext } from '../context/AppContext.jsx';
import useProfile from '../hooks/useProfile.js';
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

function formatLocation(location) {
  if (!location) return 'No indicada';
  if (typeof location !== 'object') return 'No indicada';

  return [
    location.city,
    location.street,
    location.postalCode
  ].filter(Boolean).join(', ') || 'No indicada';
}

export default function Layout() {
  const navigate = useNavigate();
  const {
    currentUser,
    logout
  } = useAppContext();
  const {
    profile,
    loading: profileLoading,
    error: profileError,
    loadProfile
  } = useProfile();

  const [loggingOut, setLoggingOut] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const profileName = profile?.name || currentUser?.profile?.name;
  const displayName = profileName || currentUser?.email || 'Administrador';
  const profileInitials = getProfileInitials(profileName || '');

  async function handleProfileToggle() {
    const shouldOpen = !profileOpen;
    setProfileOpen(shouldOpen);

    if (shouldOpen) {
      try {
        await loadProfile();
      } catch {
        // El error se muestra dentro del panel de perfil.
      }
    }
  }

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
            <div className="admin-profile">
              <button
                type="button"
                className="admin-profile-trigger"
                onClick={handleProfileToggle}
                aria-expanded={profileOpen}
                aria-controls="admin-profile-panel"
              >
                <span className="admin-profile-avatar" aria-hidden="true">
                  {profileInitials}
                </span>
                <span className="admin-session-user">{displayName}</span>
                <span className="admin-profile-label">
                  Perfil <span aria-hidden="true">⌄</span>
                </span>
              </button>

              {profileOpen && (
                <section
                  id="admin-profile-panel"
                  className="admin-profile-panel"
                  aria-label="Perfil del usuario"
                >
                  <div className="admin-profile-panel-heading">
                    <strong>Mi perfil</strong>
                    <button
                      type="button"
                      className="admin-profile-close"
                      onClick={() => setProfileOpen(false)}
                      aria-label="Cerrar perfil"
                    >
                      ×
                    </button>
                  </div>

                  {profileLoading ? (
                    <p className="admin-profile-message">Cargando perfil...</p>
                  ) : profileError ? (
                    <p className="admin-profile-message admin-profile-error">
                      {profileError}
                    </p>
                  ) : (
                    <dl className="admin-profile-data">
                      <div>
                        <dt>Nombre</dt>
                        <dd>{profile?.name || 'No indicado'}</dd>
                      </div>
                      <div>
                        <dt>Teléfono</dt>
                        <dd>{profile?.phone || 'No indicado'}</dd>
                      </div>
                      <div>
                        <dt>Ubicación</dt>
                        <dd>{formatLocation(profile?.location)}</dd>
                      </div>
                      <div>
                        <dt>Correo electrónico</dt>
                        <dd>{currentUser?.email || 'No indicado'}</dd>
                      </div>
                      <div>
                        <dt>Rol</dt>
                        <dd>{currentUser?.role || 'No indicado'}</dd>
                      </div>
                    </dl>
                  )}
                </section>
              )}
            </div>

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
