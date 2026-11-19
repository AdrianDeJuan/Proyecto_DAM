import { Navigate, useLocation } from 'react-router-dom';
import Skeleton from './Skeleton.jsx';
import { useAppContext } from '../context/AppContext.jsx';

export default function RequireAdmin({ children }) {
  const location = useLocation();
  const { currentUser, authLoading, isAuthenticated } = useAppContext();

  if (authLoading) {
    return (
      <main className="container auth-loading">
        <Skeleton
          variant="line"
          count={3}
          width="50%"
        />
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

  if (String(currentUser.role).toLowerCase() !== 'admin') {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  return children;
}
