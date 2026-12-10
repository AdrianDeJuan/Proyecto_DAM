import { useEffect } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import { useVariants } from '../../hooks/useVariants';
import VariantCard from '../../features/variants/components/cards/VariantCard';
import { ROUTES } from '../../routes/paths';

export default function VariantListPage() {
  const {
    items,
    loading,
    error,
    loadAll
  } = useVariants();
  useEffect(() => {
    loadAll().catch(() => { });
  }, [loadAll]);
  return <section>
    <div className="page-header">
      <div>
        <p className="eyebrow">VARIANTES</p>
        <h1>Variantes</h1>
        <p className="muted">Gestiona SKU, precio, stock y estado de cada variante.</p>
      </div>
      <Link
        className="button"
        to={ROUTES.variantNew}>＋ Nueva variante</Link>
    </div>

    <ErrorMessage message={error} />

    {loading ?
      <Skeleton
        variant="card"
        count={3} /> :
      items.length === 0 ? <div className="empty card">
        <h2>No hay variantes</h2>
        <p>Los registros aparecerán aquí cuando se creen.</p>
        <Link
          className="button"
          to={ROUTES.variantNew}>Crear variante</Link>
      </div> : <div className="admin-entity-grid">
        {items.map((item) => <VariantCard
          key={item._id}
          item={item}
          editPath={ROUTES.variantEdit(item._id)} />)}
      </div>}
  </section>;
}
