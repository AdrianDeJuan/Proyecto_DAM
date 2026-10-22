import { Link, useNavigate } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import ProductFilters from '../components/ProductFilters';
import Pagination from '../components/Pagination';
import Loading from '../components/Loading';
import { useProducts } from '../hooks/useProducts';
import { ROUTES } from '../routes/paths';

export default function ProductList() {
  const navigate = useNavigate();
  const {
    products,
    pagination,
    filters,
    loading,
    error,
    fetchProducts,
    applyFilters,
    resetFilters,
    changePage,
    softDeleteProduct
  } = useProducts();

  async function remove(product) {
    if (!window.confirm(`¿Marcar “${product.name}” como eliminado? Podrás restaurarlo desde el dashboard.`)) return;

    try {
      await softDeleteProduct(product._id);
      navigate(ROUTES.adminProducts);
    } catch (err) {
      window.alert(err.message);
    }
  }

  async function retry() {
    try {
      await fetchProducts(filters, pagination?.page || 1);
    } catch {
      // El contexto ya expone el error para la vista.
    }
  }

  function pageChange(page) {
    changePage(page).catch(() => { });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <p className="eyebrow">MERCADO</p>
          <h1>Productos de segunda mano</h1>
          <p className="muted">Explora, filtra y gestiona los productos disponibles.</p>
        </div>
        <Link className="button" to={ROUTES.productNew}>+ Vender producto</Link>
      </div>

      {/*<ProductFilters values={filters} onChange={applyFilters} onReset={resetFilters} />*/}

      {error && (
        <div className="alert error">
          <span>{error}</span>
          <button className="button button-ghost" onClick={retry}>Reintentar</button>
        </div>
      )}

      {!error && loading ? (
        <Loading text="Cargando productos…" />
      ) : products.length === 0 ? (
        <div className="empty card">
          <div className="empty-icon">⌕</div>
          <h2>No se encontraron productos</h2>
          <p>Prueba a cambiar los filtros o publica el primer producto.</p>
          <Link className="button" to={ROUTES.productNew}>Vender producto</Link>
        </div>
      ) : (
        <>
          <div className="results-bar">
            <span>{pagination?.total ?? products.length} producto{pagination?.total === 1 ? '' : 's'}</span>
            {pagination?.totalPages > 1 && <span>Página {pagination.page} de {pagination.totalPages}</span>}
          </div>

          <div className="product-list">
            {products.map((product) => <ProductCard key={product._id} product={product} onDelete={remove} />)}
          </div>

          <Pagination pagination={pagination} onPageChange={pageChange} />
        </>
      )}
    </section>
  );
}
