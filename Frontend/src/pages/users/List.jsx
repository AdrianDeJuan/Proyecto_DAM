import { useEffect } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import { useUsers } from '../../hooks/useUsers';
import UserCard from '../../features/users/components/cards/UserCard';
import { ROUTES } from '../../routes/paths';

export default function UserListPage() {
  const {
    items,
    loading,
    error,
    loadAll
  } = useUsers();
  useEffect(() => {
    loadAll().catch(() => { });
  }, [loadAll]);
  return <section>
    <div className="page-header">
      <div>
        <p className="eyebrow">USUARIOS</p>
        <h1>Usuarios</h1>
        <p className="muted">Gestiona usuarios, roles y ubicaciones habituales.</p>
      </div>
      <Link
        className="button"
        to={ROUTES.userNew}>＋ Nuevo usuario</Link>
    </div>

    <ErrorMessage message={error} />

    {loading ?
      <Skeleton
        variant="card"
        count={3} /> :
      items.length === 0 ? <div className="empty card">
        <h2>No hay usuarios</h2>
        <p>Los registros aparecerán aquí cuando se creen.</p>
        <Link
          className="button"
          to={ROUTES.userNew}>Crear usuario</Link>
      </div> : <div className="admin-entity-grid">
        {items.map((item) => <UserCard
          key={item._id}
          item={item}
          editPath={ROUTES.userEdit(item._id)} />)}
      </div>}
  </section>;
}
