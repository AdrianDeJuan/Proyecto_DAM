import { NavLink, Outlet } from 'react-router-dom';
import { ROUTES } from '../routes/paths';

export default function Layout() {
  return (
    <div className="app-shell">
      <header className="topbar admin-topbar">
        <div className="container nav-wrap">
          <NavLink to={ROUTES.adminProducts} className="brand">
            <span className="brand-mark">S</span>
            <span className="brand-copy">
              <strong>Segunda Mano</strong>
              <small>Panel de administración</small>
            </span>
          </NavLink>

          <nav className="nav-links" aria-label="Navegación principal">
            <NavLink to={ROUTES.adminProducts} end>Dashboard</NavLink>
            <NavLink to={ROUTES.products}>Catálogo</NavLink>
            <NavLink to={ROUTES.productNew} className="button button-small">＋ Nuevo producto</NavLink>
          </nav>
        </div>
      </header>

      <main className="container main-content">
        <Outlet />
      </main>
    </div>
  );
}
