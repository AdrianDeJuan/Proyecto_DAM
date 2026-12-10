import { Navigate, Outlet } from 'react-router-dom';
import ThemeSelector from '../../components/ThemeSelector.jsx';
import { useAppContext } from '../../context/AppContext.jsx';
import { ROUTES } from '../paths.js';

/** Restricts login/register pages to visitors without an active session. */
export default function GuestOnly({ redirectTo = ROUTES.home }) {
  const { authLoading, isAuthenticated, hasRole } = useAppContext();

  if (authLoading) {
    return (
      <main className="auth-page">
        <div className="auth-theme-control">
          <ThemeSelector />
        </div>
        <div className="auth-card card">
          <p className="muted">Comprobando la sesión…</p>
        </div>
      </main>
    );
  }

  if (isAuthenticated) {
    const target = hasRole('admin') ? ROUTES.adminProducts : redirectTo;
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
