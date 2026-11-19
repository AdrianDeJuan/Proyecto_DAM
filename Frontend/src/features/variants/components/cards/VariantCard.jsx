import { Link } from 'react-router-dom';

const money = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

export default function VariantCard({
  item,
  editPath,
  deleted = false,
  onDelete,
  onRestore,
  onToggleActive,
  onStatusChange,
  busyId
}) {
  const image = item.images?.[0]?.url;
  const definitions = item.product?.category?.variantAttributes || [];
  const attributes = Object.entries(item.attributes || {}).map(([key, value]) => {
    const definition = definitions.find((field) => field.key === key);
    return `${definition?.label || key}: ${typeof value === 'boolean' ? (value ? 'Sí' : 'No') : value}`;
  });

  return (
    <article className={`card admin-entity-card${deleted ? ' admin-row-deleted' : ''}`}>
      <div className="entity-card-image-wrap">
        {image ? <img className="entity-card-image" src={image} alt={item.sku || 'Imagen de variante'} loading="lazy" /> : (
          <div className="entity-card-image-placeholder">Sin imagen</div>
        )}
      </div>
      <div className="admin-entity-card-head">
        <div>
          <p className="eyebrow">VARIANTE</p>
          <h2>{item.sku}</h2>
        </div>
        <span className={deleted ? 'deleted-state-pill' : item.isActive === false ? 'deleted-status-value' : 'visible-state-pill'}>
          {deleted ? 'Eliminada' : item.isActive === false ? 'Inactiva' : 'Activa'}
        </span>
      </div>
      <p>{item.product?.name || 'Producto sin cargar'}</p>
      <small>{attributes.join(' · ') || 'Sin atributos configurados'}</small>
      <div className="admin-entity-card-data">
        <strong>{money.format(Number(item.price) || 0)}</strong>
        <span>Stock: {item.stock ?? 0}</span>
        <span>Estado: {item.status || 'available'}</span>
      </div>
      <div className="card-actions">
        {editPath && !deleted && <Link className="button button-ghost" to={editPath}>Editar</Link>}
        {!deleted && onStatusChange && <select
          disabled={busyId === item._id}
          className="admin-status-select"
          value={item.status || 'available'}
          onChange={(event) => onStatusChange(item, event.target.value)}>
          <option value="available">Disponible</option>
          <option value="reserved">Reservada</option>
          <option value="sold">Vendida</option>
        </select>}
        {!deleted && onToggleActive && <button
          type="button"
          disabled={busyId === item._id}
          className="button button-ghost"
          onClick={() => onToggleActive(item, item.isActive === false)}>
          {item.isActive === false ? 'Activar' : 'Desactivar'}
        </button>}
        {!deleted && onDelete && <button
          type="button"
          disabled={busyId === item._id}
          className="button button-danger"
          onClick={() => onDelete(item)}>Eliminar</button>}
        {deleted && onRestore && <button
          type="button"
          disabled={busyId === item._id}
          className="button"
          onClick={() => onRestore(item)}>Restaurar</button>}
      </div>
    </article>
  );
}
