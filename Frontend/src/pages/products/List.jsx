import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import ProductCard from '../../features/products/components/cards/ProductCard';
import { useProducts } from '../../hooks/useProducts';
import { ROUTES } from '../../routes/paths';

// Se mantienen fuera de uso los componentes antiguos: este listado ya no
// tiene filtros ni paginación porque el endpoint actual devuelve todos los registros.
// import ProductFilters from '../../components/ProductFilters';
// import Pagination from '../../components/Pagination';

export default function ProductListPage() {
  const {
    products,
    loading,
    error,
    loadProducts,
    softDeleteProduct
  } = useProducts();
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    loadProducts().catch(() => { });
  }, [loadProducts]);

  async function remove(product) {
    if (!window.confirm(`¿Marcar “${product.name}” como eliminado?`)) return;
    setActionError('');
    try {
      await softDeleteProduct(product._id);
    } catch (err) {
      setActionError(err.message || 'No se pudo eliminar el producto.');
    }
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <p className="eyebrow">PRODUCTOS</p>

          <h1>Catálogo de productos</h1>

          <p className="muted">Consulta los productos y gestiona todas sus variantes desde el detalle.</p>
        </div>

        <Link
          className="button"
          to={ROUTES.productNew}>+ Nuevo producto</Link>
      </div>

      <ErrorMessage message={actionError} />

      <ErrorMessage message={error} />

      {loading ?
        (
          <Skeleton
            variant="card"
            count={4} />
        ) :
        products.length === 0 ? (
          <div className="empty card">
            <div className="empty-icon">⌕</div>

            <h2>No hay productos</h2>

            <p>Cuando crees tu primer producto aparecerá aquí.</p>

            <Link
              className="button"
              to={ROUTES.productNew}>Crear producto</Link>
          </div>
        ) : (
          <>
            <div className="results-bar"><span>{products.length} producto(s)</span></div>

            <div className="product-list">
              {products.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onDelete={remove} />
              ))}
            </div>
          </>
        )}
    </section>
  );
}
