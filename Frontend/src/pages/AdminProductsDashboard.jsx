import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Loading from '../components/Loading';
import { DEFAULT_FILTERS } from '../context/ProductsContext';
import { useProducts } from '../hooks/useProducts';
import { ROUTES } from '../routes/paths';

const ADMIN_PAGE_SIZE = 100;

const STATUS_LABELS = {
  available: 'Disponible',
  reserved: 'Reservado',
  sold: 'Vendido'
};

const PRICE_FORMAT = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2
});

function formatDate(date) {
  if (!date) return '—';
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleString('es-ES');
}

function ProductRow({
  product,
  deleted,
  busyAction,
  onStatusChange,
  onActiveChange,
  onSoftDelete,
  onRestore
}) {
  const active = product.isActive !== false;
  const image = product.images?.[0];

  return (
    <tr className={`admin-row${deleted ? ' admin-row-deleted' : ''}`}>
      <td className="admin-product-column">
        <div className="admin-product">
          {image ? (
            <img className="admin-thumb" src={image} alt={product.name || 'Producto'} />
          ) : (
            <div className="admin-thumb admin-thumb-placeholder" aria-hidden="true">◎</div>
          )}
          <div className="admin-product-details">
            <div className="admin-product-name-line">
              <strong>{product.name || 'Producto sin nombre'}</strong>
              {deleted && <span className="deleted-pill">SOFT DELETE</span>}
            </div>
            <span className="admin-category">
              {product.category || 'Sin categoría'} · {product.seller || 'Sin vendedor'}
            </span>
            <span className="admin-id" title={product._id}>ID: {product._id}</span>
          </div>
        </div>
      </td>

      <td className="admin-price">{PRICE_FORMAT.format(Number(product.price) || 0)}</td>

      <td>
        {deleted ? (
          <span className="deleted-status-value">
            {STATUS_LABELS[product.status] || product.status || 'Sin estado'}
          </span>
        ) : (
          <select
            aria-label={`Cambiar estado de ${product.name}`}
            className="admin-status-select"
            value={product.status || 'available'}
            disabled={Boolean(busyAction)}
            onChange={(event) => onStatusChange(product, event.target.value)}
          >
            <option value="available">Disponible</option>
            <option value="reserved">Reservado</option>
            <option value="sold">Vendido</option>
          </select>
        )}
      </td>

      <td>
        <button
          type="button"
          className={`active-toggle ${active ? 'active-toggle-on' : 'active-toggle-off'}${deleted ? ' active-toggle-deleted' : ''}`}
          aria-pressed={active}
          aria-label={`${active ? 'Desactivar' : 'Activar'} ${product.name}`}
          disabled={deleted || Boolean(busyAction)}
          onClick={() => onActiveChange(product, !active)}
          title={deleted ? 'Restaura el producto antes de cambiar isActive' : 'Haz clic para cambiar isActive'}
        >
          <span className="toggle-dot" />
          {active ? 'Activo' : 'Inactivo'}
        </button>
      </td>

      <td className="admin-deletion-column">
        {deleted ? (
          <div className="deletion-info">
            <span className="deleted-state-pill"><span className="state-dot" /> Eliminado lógicamente</span>
            <small>{formatDate(product.deletedAt)}</small>
          </div>
        ) : (
          <span className="visible-state-pill"><span className="state-dot" /> En catálogo</span>
        )}
      </td>

      <td>
        <div className="admin-actions">
          <Link className="admin-action admin-action-secondary" to={ROUTES.productDetails(product._id)} title="Ver detalle">
            Ver
          </Link>
          {!deleted && (
            <Link className="admin-action admin-action-secondary" to={ROUTES.productEdit(product._id)} title="Editar producto">
              Editar
            </Link>
          )}
          {deleted ? (
            <button
              type="button"
              className="admin-action admin-action-restore"
              disabled={Boolean(busyAction)}
              onClick={() => onRestore(product)}
              title="Restaurar el soft delete de este producto"
            >
              {busyAction === 'restore' ? 'Restaurando…' : 'Restore Soft Delete'}
            </button>
          ) : (
            <button
              type="button"
              className="admin-action admin-action-danger"
              disabled={Boolean(busyAction)}
              onClick={() => onSoftDelete(product)}
            >
              {busyAction === 'delete' ? 'Eliminando…' : 'Soft Delete'}
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

export default function AdminProductsDashboard() {
  const {
    products,
    softDeletedProducts,
    loading,
    error,
    fetchProducts,
    softDeleteProduct,
    restoreDeletedProduct,
    updateProductIsActive,
    changeProductStatus
  } = useProducts();

  const [busyRows, setBusyRows] = useState({});
  const [feedback, setFeedback] = useState(null);
  const requestedAdminList = useRef(false);

  // The API accepts up to 100 items per request. Load that size for this simple
  // admin screen without changing how the public product list is paginated.
  useEffect(() => {
    if (loading || requestedAdminList.current) return;
    requestedAdminList.current = true;
    fetchProducts(DEFAULT_FILTERS, 1, ADMIN_PAGE_SIZE).catch(() => {});
  }, [loading, fetchProducts]);

  const deletedIds = useMemo(
    () => new Set(softDeletedProducts.map((product) => product._id)),
    [softDeletedProducts]
  );

  const tableProducts = useMemo(() => {
    const byId = new Map(products.map((product) => [product._id, product]));
    softDeletedProducts.forEach((product) => {
      if (!byId.has(product._id)) byId.set(product._id, product);
    });

    // Keep deleted products among the normal rows in their usual creation-date order.
    return [...byId.values()].sort((left, right) => {
      const leftDate = new Date(left.createdAt || 0).getTime() || 0;
      const rightDate = new Date(right.createdAt || 0).getTime() || 0;
      return rightDate - leftDate;
    });
  }, [products, softDeletedProducts]);

  const activeCount = tableProducts.filter((product) => product.isActive !== false).length;
  const inactiveCount = tableProducts.filter((product) => product.isActive === false).length;
  const deletedCount = tableProducts.filter((product) => deletedIds.has(product._id) || Boolean(product.deletedAt)).length;

  function setRowBusy(id, action) {
    setBusyRows((current) => ({ ...current, [id]: action }));
  }

  function clearRowBusy(id) {
    setBusyRows((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  async function handleStatusChange(product, status) {
    setRowBusy(product._id, 'status');
    setFeedback(null);
    try {
      await changeProductStatus(product._id, status);
      setFeedback({ type: 'success', text: `Estado de “${product.name}” actualizado a ${STATUS_LABELS[status]}.` });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo cambiar el estado.' });
    } finally {
      clearRowBusy(product._id);
    }
  }

  async function handleActiveChange(product, isActive) {
    setRowBusy(product._id, 'active');
    setFeedback(null);
    try {
      await updateProductIsActive(product._id, isActive);
      setFeedback({ type: 'success', text: `“${product.name}” ahora está ${isActive ? 'activo' : 'inactivo'}.` });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo cambiar isActive.' });
    } finally {
      clearRowBusy(product._id);
    }
  }

  async function handleSoftDelete(product) {
    const confirmed = window.confirm(
      `¿Marcar “${product.name}” como eliminado? Seguirá visible en gris en este panel y podrás restaurarlo.`
    );
    if (!confirmed) return;

    setRowBusy(product._id, 'delete');
    setFeedback(null);
    try {
      await softDeleteProduct(product._id);
      setFeedback({
        type: 'success',
        text: `“${product.name}” está marcado como eliminado. Sigue en la lista, en gris, y no se ha borrado físicamente.`
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo realizar el soft delete.' });
    } finally {
      clearRowBusy(product._id);
    }
  }

  async function handleRestore(product) {
    const confirmed = window.confirm(`¿Restaurar el soft delete de “${product.name}”?`);
    if (!confirmed) return;

    setRowBusy(product._id, 'restore');
    setFeedback(null);
    try {
      await restoreDeletedProduct(product._id);
      setFeedback({ type: 'success', text: `“${product.name}” se ha restaurado y vuelve a estar disponible en el catálogo.` });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo restaurar el producto.' });
    } finally {
      clearRowBusy(product._id);
    }
  }

  async function retry() {
    try {
      await fetchProducts(DEFAULT_FILTERS, 1, ADMIN_PAGE_SIZE);
    } catch {
      // El error ya se expone en el contexto.
    }
  }

  return (
    <section className="admin-dashboard page-enter">
      <header className="admin-page-header">
        <div>
          <p className="eyebrow">PANEL DE ADMINISTRACIÓN</p>
          <h1>Gestión de productos</h1>
          <p className="muted">Consulta los productos y gestiona su estado, activación y soft delete desde una sola lista.</p>
        </div>
        <Link className="button admin-primary-button" to={ROUTES.productNew}>＋ Nuevo producto</Link>
      </header>

      <div className="admin-stats-grid">
        <article className="admin-stat-card">
          <span className="admin-stat-icon admin-stat-icon-teal">▤</span>
          <div><p>Total de productos</p><strong>{tableProducts.length}</strong><small>Incluye los eliminados lógicamente</small></div>
        </article>
        <article className="admin-stat-card">
          <span className="admin-stat-icon admin-stat-icon-green">✓</span>
          <div><p>Activos</p><strong>{activeCount}</strong><small>isActive = true</small></div>
        </article>
        <article className="admin-stat-card">
          <span className="admin-stat-icon admin-stat-icon-amber">Ⅱ</span>
          <div><p>Inactivos</p><strong>{inactiveCount}</strong><small>isActive = false</small></div>
        </article>
        <article className="admin-stat-card admin-stat-deleted">
          <span className="admin-stat-icon admin-stat-icon-red">⌫</span>
          <div><p>Soft delete</p><strong>{deletedCount}</strong><small>Siguen en la lista en gris</small></div>
        </article>
      </div>

      {feedback && (
        <div className={`admin-feedback ${feedback.type === 'error' ? 'admin-feedback-error' : 'admin-feedback-success'}`} role="status">
          <span>{feedback.type === 'error' ? '!' : '✓'}</span>
          <p>{feedback.text}</p>
          <button type="button" aria-label="Cerrar aviso" onClick={() => setFeedback(null)}>×</button>
        </div>
      )}

      {error && (
        <div className="alert error">
          <span>{error}</span>
          <button className="button button-ghost" onClick={retry} type="button">Reintentar</button>
        </div>
      )}

      {loading ? (
        <Loading text="Cargando productos…" />
      ) : tableProducts.length === 0 ? (
        <div className="admin-empty card">
          <span className="admin-empty-icon">⌕</span>
          <h2>No hay productos</h2>
          <p>Cuando haya productos en el catálogo, aparecerán aquí para que puedas gestionarlos.</p>
        </div>
      ) : (
        <>
          <div className="admin-table-heading">
            <div>
              <h2>Todos los productos</h2>
              <p>{tableProducts.length} producto(s), incluidos los que tienen soft delete</p>
            </div>
          </div>

          <div className="admin-table-card card">
            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Precio</th>
                    <th>Status</th>
                    <th>Activo</th>
                    <th>Eliminación</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {tableProducts.map((product) => {
                    const deleted = deletedIds.has(product._id) || Boolean(product.deletedAt);
                    return (
                      <ProductRow
                        key={product._id}
                        product={product}
                        deleted={deleted}
                        busyAction={busyRows[product._id]}
                        onStatusChange={handleStatusChange}
                        onActiveChange={handleActiveChange}
                        onSoftDelete={handleSoftDelete}
                        onRestore={handleRestore}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
