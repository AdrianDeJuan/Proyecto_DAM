import { useEffect } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import { useRoles } from '../../hooks/useRoles';
import RoleCard from '../../features/roles/components/cards/RoleCard';
import { ROUTES } from '../../routes/paths';

export default function RoleListPage() {
  const {
    items,
    loading,
    error,
    loadAll
  } = useRoles();
  useEffect(() => {
    loadAll().catch(() => { });
  }, [loadAll]);
  return <section>
    <div className="page-header">
      <div>
        <p className="eyebrow">ROLES</p>
        <h1>Roles</h1>
        <p className="muted">Gestiona los roles y permisos disponibles.</p>
      </div>
      <Link
        className="button"
        to={ROUTES.roleNew}>＋ Nuevo rol</Link>
    </div>

    <ErrorMessage message={error} />

    {loading ?
      <Skeleton
        variant="card"
        count={3} /> :
      items.length === 0 ? <div className="empty card">
        <h2>No hay roles</h2>
        <p>Los registros aparecerán aquí cuando se creen.</p>
        <Link
          className="button"
          to={ROUTES.roleNew}>Crear rol</Link>
      </div> : <div className="admin-entity-grid">
        {items.map((item) => <RoleCard
          key={item._id}
          item={item}
          editPath={ROUTES.roleEdit(item._id)} />)}
      </div>}
  </section>;
}
