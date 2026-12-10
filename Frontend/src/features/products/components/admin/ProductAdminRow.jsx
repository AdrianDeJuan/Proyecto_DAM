import { Link } from 'react-router-dom';
import { ROUTES } from '../../../../routes/paths.js';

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

export default function ProductAdminRow({
  product,
  deleted,
  busyAction,
  onStatusChange,
  onActiveChange,
  onSoftDelete,
  onRestore
}) {
  const activeVariants = (product.variants || []).filter((item) => (
    item.isActive !== false && item.status === 'available'
  ));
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
          {image ? (
            <img className="admin-thumb" src={image} alt={product.name} />
          ) : (
            <div className="admin-thumb admin-thumb-placeholder">◎</div>
          )}
          <div className="admin-product-details">
            <div className="admin-product-name-line">
              <strong>{product.name}</strong>
              {deleted && <span className="deleted-pill">ELIMINADO</span>}
            </div>
            <span className="admin-category">{category} · {seller}</span>
            <span className="admin-id" title={product._id}>ID: {product._id}</span>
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
        ) : (
          <span className="visible-state-pill"><span className="state-dot" /> En catálogo</span>
        )}
      </td>

      <td>
        <div className="admin-actions">
          {!deleted && (
            <>
              <Link className="admin-action admin-action-secondary" to={ROUTES.productDetail(product._id)}>Ver</Link>
              <Link className="admin-action admin-action-secondary" to={ROUTES.productEdit(product._id)}>Editar</Link>
              <button
                type="button"
                className="admin-action admin-action-danger"
                disabled={Boolean(busyAction)}
                onClick={() => onSoftDelete(product)}
              >
                {busyAction === 'delete' ? 'Eliminando…' : 'Eliminar'}
              </button>
            </>
          )}

          {deleted && (
            <button
              type="button"
              className="admin-action admin-action-restore"
              disabled={Boolean(busyAction)}
              onClick={() => onRestore(product)}
            >
              {busyAction === 'restore' ? 'Restaurando…' : 'Restaurar'}
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
