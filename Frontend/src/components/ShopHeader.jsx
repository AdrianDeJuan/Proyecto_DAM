import { Link } from 'react-router-dom';
import { useAppContext } from '../context/AppContext.jsx';
import { ROUTES } from '../routes/paths.js';

export default function ShopHeader({ active = '' }) {
  const { currentUser, isAuthenticated, authLoading, hasRole } = useAppContext();
  const isAdmin = isAuthenticated && hasRole('admin');
  const profileName = currentUser?.profile?.name || currentUser?.email || 'Mi perfil';
  const profileAvatar = currentUser?.profile?.avatar?.url || '';
  const profileInitials = String(profileName)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toLocaleUpperCase('es-ES') || 'U';

  return (
    <header className="shop-site-header">
      <div className="shop-container shop-site-header-inner">
        <Link to={ROUTES.shopHome} className="shop-brand" aria-label="ReVendia, inicio">
          <span className="shop-brand-mark">R</span>
          <span>ReVendia</span>
        </Link>

        <nav className="shop-site-navigation" aria-label="Navegación de la tienda">
          <Link className={active === 'home' ? 'is-active' : ''} to={ROUTES.shopHome}>Inicio</Link>
          <Link className={active === 'catalog' ? 'is-active' : ''} to={ROUTES.shopProducts}>Catálogo</Link>
        </nav>

        {authLoading ? (
          <span className="shop-auth-status" aria-live="polite">Comprobando sesión…</span>
        ) : isAuthenticated ? (
          <div className="shop-account-actions">
            <Link to={ROUTES.profile} className="shop-profile-link">
              <span className="shop-profile-avatar" aria-hidden="true">
                {profileAvatar ? <img src={profileAvatar} alt="" /> : profileInitials}
              </span>
              <span>Mi perfil</span>
            </Link>
            {isAdmin && (
              <Link to={ROUTES.adminProducts} className="shop-dashboard-link">
                Ir al dashboard
              </Link>
            )}
          </div>
        ) : (
          <div className="shop-guest-actions">
            <Link to={ROUTES.register} className="shop-register-link">Registrarse</Link>
            <Link to={ROUTES.login} className="shop-login-link">Iniciar sesión</Link>
          </div>
        )}
      </div>
    </header>
  );
}
