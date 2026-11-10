import { NavLink, Outlet } from 'react-router-dom';
import { ROUTES } from '../routes/paths';

export default function Layout() {
  return (
    <div className="app-shell">
      <header className="topbar admin-topbar">
        <div className="container nav-wrap">
          <NavLink
            to={ROUTES.adminProducts}
            className="brand">
            <span className="brand-mark">R</span>

            <span className="brand-copy">
              <strong>ReVendia</strong>
              <small>Panel de administración</small>
            </span>
          </NavLink>

          <nav
            className="nav-links"
            aria-label="Navegación principal">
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
              className="button button-small">＋ Nuevo producto</NavLink>
          </nav>
        </div>
      </header>

      <main className="container main-content"><Outlet /></main>
    </div>
  );
}
