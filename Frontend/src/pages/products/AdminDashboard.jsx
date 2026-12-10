import { useEffect, useMemo, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import AdminFilterPanel from '../../features/shared/components/admin/AdminFilterPanel';
import { matchesAdminSearch, countActiveAdminFilters } from '../../features/shared/utils/admin-filters';
import { useProducts } from '../../hooks/useProducts';
import { ROUTES } from '../../routes/paths';
import ProductAdminRow from '../../features/products/components/admin/ProductAdminRow.jsx';

const DEFAULT_FILTERS = { search: '', category: 'all', seller: 'all', status: 'all', activity: 'all', record: 'all', minPrice: '', maxPrice: '' };

export default function ProductAdminDashboardPage() {
  const {
    products,
    deletedProducts,
    loading,
    error,
    loadDashboard,
    softDeleteProduct,
    restoreDeletedProduct,
    updateProductIsActive,
    changeProductStatus
  } = useProducts();
  const [busyRows, setBusyRows] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    loadDashboard().catch(() => { });
  }, [loadDashboard]);

  const allRows = useMemo(() => ([
    ...products.map((product) => ({
      ...product,
      isDeleted: false
    })),
    ...deletedProducts.map((product) => ({
      ...product,
      isDeleted: true
    }))
  ]).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)), [products,
    deletedProducts]);

  const rows = useMemo(() => allRows.filter((product) => {
    const sellerName = product.seller?.displayName || product.seller?.user?.profile?.name || product.seller?.user?.name;
    const variantPrices = (product.variants || [])
      .filter((variant) => variant.isActive !== false && variant.status === 'available')
      .map((variant) => Number(variant.price))
      .filter(Number.isFinite);
    if (!matchesAdminSearch([
      product.name, product.slug, product.description, product.category?.name,
      product.seller?.user?.email, sellerName, product.location?.city
    ], filters.search)) return false;
    if (filters.category !== 'all' && String(product.category?._id || '') !== filters.category) return false;
    if (filters.seller !== 'all' && String(product.seller?._id || '') !== filters.seller) return false;
    if (filters.status !== 'all' && product.status !== filters.status) return false;
    if (filters.activity === 'active' && product.isActive === false) return false;
    if (filters.activity === 'inactive' && product.isActive !== false) return false;
    if (filters.record === 'catalog' && product.isDeleted) return false;
    if (filters.record === 'trash' && !product.isDeleted) return false;
    if (filters.minPrice !== '' || filters.maxPrice !== '') {
      if (!variantPrices.some((price) => (
        (filters.minPrice === '' || price >= Number(filters.minPrice)) &&
        (filters.maxPrice === '' || price <= Number(filters.maxPrice))
      ))) return false;
    }
    return true;
  }), [allRows, filters]);
  const activeFiltersCount = countActiveAdminFilters(filters);
  const clearFilters = () => setFilters(DEFAULT_FILTERS);
  const optionProducts = allRows;
  const categoryOptions = [...new Map(optionProducts.filter((product) => product.category?._id).map((product) => [String(product.category._id), product.category.name || 'Categoría'])).entries()];
  const sellerOptions = [...new Map(optionProducts.filter((product) => product.seller?._id).map((product) => [String(product.seller._id), product.seller.displayName || product.seller.user?.profile?.name || product.seller.user?.email || 'Vendedor'])).entries()];

  const activeCount = products.filter((product) => product.isActive !== false).length;
  const inactiveCount = products.filter((product) => product.isActive === false).length;

  function setBusy(id, action) {
    setBusyRows((current) => ({
      ...current,
      [id]: action
    }));
  }

  function clearBusy(id) {
    setBusyRows((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  async function runAction(product,
    actionName,
    operation,
    successMessage) {
    setBusy(product._id, actionName);
    setFeedback(null);
    try {
      await operation();
      setFeedback({
        type: 'success',
        text: successMessage
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'No se pudo completar la acción.'
      });
    } finally {
      clearBusy(product._id);
    }
  }

  function handleStatusChange(product, status) {
    return runAction(product,
      'status',
      () => changeProductStatus(product._id, status),
      `Estado de “${product.name}” actualizado.`);
  }

  function handleActiveChange(product, isActive) {
    return runAction(product,
      'active',
      () => updateProductIsActive(product._id, isActive),
      `“${product.name}” ahora está ${isActive ? 'activo' : 'inactivo'}.`);
  }

  function handleSoftDelete(product) {
    if (!window.confirm(`¿Marcar “${product.name}” como eliminado?`)) return;
    return runAction(product,
      'delete',
      () => softDeleteProduct(product._id),
      `“${product.name}” se ha movido a la papelera.`);
  }

  function handleRestore(product) {
    if (!window.confirm(`¿Restaurar “${product.name}”?`)) return;
    return runAction(product,
      'restore',
      () => restoreDeletedProduct(product._id),
      `“${product.name}” se ha restaurado.`);
  }

  return (
    <section className="admin-dashboard page-enter">
      <header className="admin-page-header">
        <div>
          <p className="eyebrow">ADMINISTRACIÓN</p>

          <h1>Productos</h1>

          <p className="muted">Gestiona el catálogo, los estados y la papelera.</p>
        </div>

        <Link
          className="button admin-primary-button"
          to={ROUTES.productNew}>＋ Nuevo producto</Link>
      </header>

      <div className="admin-stats-grid">
        <article className="admin-stat-card">
          <span className="admin-stat-icon admin-stat-icon-teal">▦</span>
          <div>
            <p>Total</p>
            <strong>{products.length + deletedProducts.length}</strong>
            <small>Incluye papelera</small>
          </div>
        </article>

        <article className="admin-stat-card">
          <span className="admin-stat-icon admin-stat-icon-green">✓</span>
          <div>
            <p>Activos</p>
            <strong>{activeCount}</strong>
            <small>Productos no eliminados</small>
          </div>
        </article>

        <article className="admin-stat-card">
          <span className="admin-stat-icon admin-stat-icon-amber">Ⅱ</span>
          <div>
            <p>Inactivos</p>
            <strong>{inactiveCount}</strong>
            <small>isActive = false</small>
          </div>
        </article>

        <article className="admin-stat-card admin-stat-deleted">
          <span className="admin-stat-icon admin-stat-icon-red">⌫</span>
          <div>
            <p>Papelera</p>
            <strong>{deletedProducts.length}</strong>
            <small>Eliminados lógicamente</small>
          </div>
        </article>
      </div>

      {feedback && (
        <div
          className={`admin-feedback ${feedback.type === 'error' ? 'admin-feedback-error' : 'admin-feedback-success'}`}
          role="status">
          <span>{feedback.type === 'error' ? '!' : '✓'}</span>

          <p>{feedback.text}</p>

          <button
            type="button"
            aria-label="Cerrar aviso"
            onClick={() => setFeedback(null)}>×</button>
        </div>
      )}

      {error && (
        <ErrorMessage message={error}>
          <button
            type="button"
            className="button button-ghost"
            onClick={() => loadDashboard().catch(() => { })}>
            Reintentar
          </button>
        </ErrorMessage>
      )}

      <AdminFilterPanel
        title="Filtros de productos"
        searchValue={filters.search}
        searchPlaceholder="Nombre, descripción, vendedor o ubicación..."
        onSearchChange={(value) => updateFilter('search', value)}
        activeFilterCount={activeFiltersCount}
        resultCount={rows.length}
        totalCount={allRows.length}
        onClear={clearFilters}
      >
        <label className="admin-filter-control">
          <span>Categoría</span>
          <select value={filters.category} onChange={(event) => updateFilter('category', event.target.value)}>
            <option value="all">Todas las categorías</option>
            {categoryOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className="admin-filter-control">
          <span>Vendedor</span>
          <select value={filters.seller} onChange={(event) => updateFilter('seller', event.target.value)}>
            <option value="all">Todos los vendedores</option>
            {sellerOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className="admin-filter-control">
          <span>Estado del producto</span>
          <select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
            <option value="all">Todos</option>
            <option value="available">Disponible</option>
            <option value="reserved">Reservado</option>
            <option value="sold">Vendido</option>
            <option value="draft">Borrador</option>
          </select>
        </label>
        <label className="admin-filter-control">
          <span>Actividad</span>
          <select value={filters.activity} onChange={(event) => updateFilter('activity', event.target.value)}>
            <option value="all">Todas</option>
            <option value="active">Activos</option>
            <option value="inactive">Inactivos</option>
          </select>
        </label>
        <label className="admin-filter-control">
          <span>Registro</span>
          <select value={filters.record} onChange={(event) => updateFilter('record', event.target.value)}>
            <option value="all">Catálogo y papelera</option>
            <option value="catalog">Solo catálogo</option>
            <option value="trash">Solo papelera</option>
          </select>
        </label>
        <label className="admin-filter-control">
          <span>Precio mínimo (€)</span>
          <input type="number" min="0" step="0.01" value={filters.minPrice} onChange={(event) => updateFilter('minPrice', event.target.value)} placeholder="Sin mínimo" />
        </label>
        <label className="admin-filter-control">
          <span>Precio máximo (€)</span>
          <input type="number" min="0" step="0.01" value={filters.maxPrice} onChange={(event) => updateFilter('maxPrice', event.target.value)} placeholder="Sin máximo" />
        </label>
      </AdminFilterPanel>

      {loading ?
        <Skeleton
          variant="table"
          count={5} /> :
        rows.length === 0 ? (
          <div className="admin-empty card">
            <span className="admin-empty-icon">⌕</span>

            <h2>{allRows.length > 0 ? 'Sin resultados para estos filtros' : 'No hay productos'}</h2>

            <p>{allRows.length > 0 ? 'Prueba a cambiar o limpiar los filtros.' : 'Cuando crees productos aparecerán aquí para que puedas gestionarlos.'}</p>

            {allRows.length === 0 && <Link
              className="button"
              to={ROUTES.productNew}>Crear producto</Link>}
          </div>
        ) : (
          <>
            <div className="admin-table-heading">
              <div>
                <h2>Productos encontrados</h2>
                <p>{rows.length} resultados · {products.length} en catálogo · {deletedProducts.length} en papelera</p>
              </div>
            </div>

            <div className="admin-table-card card">
              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead><tr>
                    <th>Producto</th>
                    <th>Precio</th>
                    <th>Estado</th>
                    <th>Activo</th>
                    <th>Eliminación</th>
                    <th>Acciones</th>
                  </tr></thead>

                  <tbody>
                    {rows.map((product) => (
                      <ProductAdminRow

                        key={product._id}
                        product={product}
                        deleted={product.isDeleted}
                        busyAction={busyRows[product._id]}
                        onStatusChange={handleStatusChange}
                        onActiveChange={handleActiveChange}
                        onSoftDelete={handleSoftDelete}
                        onRestore={handleRestore}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
    </section>
  );
}
