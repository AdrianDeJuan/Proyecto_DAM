import { Navigate, useLocation } from 'react-router-dom';
import Skeleton from './Skeleton.jsx';
import { useAppContext } from '../context/AppContext.jsx';

export default function RequireAuth({ children }) {
  const location = useLocation();
  const { authLoading, isAuthenticated, currentUser } = useAppContext();

  if (authLoading) {
    return (
      <main className="container auth-loading">
        <Skeleton variant="line" count={3} width="50%" />
      </main>
    );
  }

  if (!isAuthenticated || !currentUser) {
    return (
      <Navigate to="/login" replace state={{ from: location }} />
    );
  }

  return children;
}
