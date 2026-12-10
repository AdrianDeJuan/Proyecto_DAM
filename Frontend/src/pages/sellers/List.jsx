import { useEffect } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import { useSellers } from '../../hooks/useSellers';
import SellerCard from '../../features/sellers/components/cards/SellerCard';
import { ROUTES } from '../../routes/paths';

export default function SellerListPage() {
  const {
    items,
    loading,
    error,
    loadAll
  } = useSellers();
  useEffect(() => {
    loadAll().catch(() => { });
  }, [loadAll]);
  return <section>
    <div className="page-header">
      <div>
        <p className="eyebrow">VENDEDORES</p>
        <h1>Vendedores</h1>
        <p className="muted">Gestiona perfiles de vendedor asociados a usuarios con rol seller.</p>
      </div>
      <Link
        className="button"
        to={ROUTES.sellerNew}>＋ Nuevo vendedor</Link>
    </div>

    <ErrorMessage message={error} />

    {loading ?
      <Skeleton
        variant="card"
        count={3} /> :
      items.length === 0 ? <div className="empty card">
        <h2>No hay vendedores</h2>
        <p>Los registros aparecerán aquí cuando se creen.</p>
        <Link
          className="button"
          to={ROUTES.sellerNew}>Crear vendedor</Link>
      </div> : <div className="admin-entity-grid">
        {items.map((item) => <SellerCard
          key={item._id}
          item={item}
          editPath={ROUTES.sellerEdit(item._id)} />)}
      </div>}
  </section>;
}
