import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Skeleton from '../../components/Skeleton.jsx';
import { useAppContext } from '../../context/AppContext.jsx';

export default function RequireAdmin() {
  const location = useLocation();
  const {
    currentUser,
    authLoading,
    isAuthenticated,
    hasRole
  } = useAppContext();

  if (authLoading) {
    return (
      <main className="container auth-loading">
        <Skeleton variant="line" count={3} width="50%" />
      </main>
    );
  }

  if (!isAuthenticated || !currentUser) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (!hasRole('admin')) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
