import { useEffect, useMemo, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import { useProducts } from '../../hooks/useProducts';
import { ROUTES } from '../../routes/paths';

const STATUS_LABELS = {
  available: 'Disponible',
  reserved: 'Reservado',
  sold: 'Vendido',
  draft: 'Borrador'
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
  const activeVariants = (product.variants || []).filter((item) => item.isActive !== false && item.status === 'available');
  const lowestPrice = activeVariants.length
    ? Math.min(...activeVariants.map((item) => Number(item.price) || 0))
    : null;
  const image = product.images?.[0]?.url;
  const category = product.category?.name || 'Sin categoría';
  const seller = product.seller?.displayName || product.seller?.user?.name || 'Sin vendedor';
  const active = product.isActive !== false;

  return (
    <tr className={`admin-row${deleted ? ' admin-row-deleted' : ''}`}>
      <td className="admin-product-column">
        <div className="admin-product">
          {image ? <img
            className="admin-thumb"
            src={image}
            alt={product.name} /> : <div className="admin-thumb admin-thumb-placeholder">◎</div>}

          <div className="admin-product-details">
            <div className="admin-product-name-line">
              <strong>{product.name}</strong>

              {deleted && <span className="deleted-pill">ELIMINADO</span>}
            </div>

            <span className="admin-category">{category} · {seller}</span>

            <span
              className="admin-id"
              title={product._id}>ID: {product._id}</span>
          </div>
        </div>
      </td>

      <td className="admin-price">
        {lowestPrice === null ? '—' : `Desde ${PRICE_FORMAT.format(lowestPrice)}`}
      </td>

      <td>
        {deleted ? (
          <span className="deleted-status-value">
            {STATUS_LABELS[product.status] || product.status}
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

            <option value="draft">Borrador</option>
          </select>
        )}
      </td>

      <td>
        <button

          type="button"
          className={`active-toggle ${active ? 'active-toggle-on' : 'active-toggle-off'}${deleted ? ' active-toggle-deleted' : ''}`}
          aria-pressed={active}
          disabled={deleted || Boolean(busyAction)}
          onClick={() => onActiveChange(product, !active)}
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
        ) : <span className="visible-state-pill"><span className="state-dot" /> En catálogo</span>}
      </td>

      <td>
        <div className="admin-actions">
          {!deleted && (
            <>
              <Link
                className="admin-action admin-action-secondary"
                to={ROUTES.productDetail(product._id)}>Ver</Link>
              <Link
                className="admin-action admin-action-secondary"
                to={ROUTES.productEdit(product._id)}>Editar</Link>

              <button
                type="button"
                className="admin-action admin-action-danger"
                disabled={Boolean(busyAction)}
                onClick={() => onSoftDelete(product)}>
                {busyAction === 'delete' ? 'Eliminando…' : 'Eliminar'}
              </button>
            </>
          )}

          {deleted && (
            <button
              type="button"
              className="admin-action admin-action-restore"
              disabled={Boolean(busyAction)}
              onClick={() => onRestore(product)}>
              {busyAction === 'restore' ? 'Restaurando…' : 'Restaurar'}
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

export default function AdminDashboard() {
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

  useEffect(() => {
    loadDashboard().catch(() => { });
  }, [loadDashboard]);

  const rows = useMemo(() => ([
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

      {loading ?
        <Skeleton
          variant="table"
          count={5} /> :
        rows.length === 0 ? (
          <div className="admin-empty card">
            <span className="admin-empty-icon">⌕</span>

            <h2>No hay productos</h2>

            <p>Cuando crees productos aparecerán aquí para que puedas gestionarlos.</p>

            <Link
              className="button"
              to={ROUTES.productNew}>Crear producto</Link>
          </div>
        ) : (
          <>
            <div className="admin-table-heading">
              <div>
                <h2>Todos los productos</h2>
                <p>{products.length} activos en gestión · {deletedProducts.length} en papelera</p>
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
                      <ProductRow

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
