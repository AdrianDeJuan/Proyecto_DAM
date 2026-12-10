import { useEffect } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import { useCategories } from '../../hooks/useCategories';
import CategoryCard from '../../features/categories/components/cards/CategoryCard';
import { ROUTES } from '../../routes/paths';

export default function CategoryListPage() {
  const {
    items,
    loading,
    error,
    loadAll
  } = useCategories();
  useEffect(() => {
    loadAll().catch(() => { });
  }, [loadAll]);
  return <section>
    <div className="page-header">
      <div>
        <p className="eyebrow">CATEGORÍAS</p>
        <h1>Categorías</h1>
        <p className="muted">Gestiona las categorías del catálogo.</p>
      </div>
      <Link
        className="button"
        to={ROUTES.categoryNew}>＋ Nuevo categoría</Link>
    </div>

    <ErrorMessage message={error} />

    {loading ?
      <Skeleton
        variant="card"
        count={3} /> :
      items.length === 0 ? <div className="empty card">
        <h2>No hay categorías</h2>
        <p>Los registros aparecerán aquí cuando se creen.</p>
        <Link
          className="button"
          to={ROUTES.categoryNew}>Crear categoría</Link>
      </div> : <div className="admin-entity-grid">
        {items.map((item) => <CategoryCard
          key={item._id}
          item={item}
          editPath={ROUTES.categoryEdit(item._id)} />)}
      </div>}
  </section>;
}
