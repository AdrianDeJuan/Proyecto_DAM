import { Link } from 'react-router-dom';
export default function LocationCard({
  item,
  editPath,
  deleted = false,
  onDelete,
  onRestore,
  onToggleActive,
  busyId
}) {
  const image = item.images?.[0]?.url;
  const ownerAccountDeleted = Boolean(item.user?.deletedAt);
  const deletedWithOwner = Boolean(
    ownerAccountDeleted && item.deletedAt &&
    new Date(item.user.deletedAt).getTime() === new Date(item.deletedAt).getTime()
  );
  return <article className={`card admin-entity-card${deleted ? ' admin-row-deleted' : ''}`}>
    <div className="entity-card-image-wrap">
      {image ? (
        <img
          className="entity-card-image"
          src={image}
          alt={item.name || item.city || item.sku || 'Imagen'}
          loading="lazy" />
      ) : (
        <div className="entity-card-image-placeholder">Sin imagen</div>
      )}
    </div>
    <div className="admin-entity-card-head">
      <div>
        <p className="eyebrow">UBICACIÓN</p>
        <h2>{item.city}</h2>
      </div>
      <span className={deleted ?
        'deleted-state-pill' :
        item.isActive === false ? 'deleted-status-value' : 'visible-state-pill'}>
        {deleted ?
          'Eliminada' :
          item.isActive === false ? 'Inactiva' : 'Activa'}
      </span>
    </div>
    <p>
      {item.street || 'Sin calle o punto de encuentro'}
    </p>
    <small>Código postal: {item.postalCode || '—'}</small>
    <small>Propietario: {item.user?.profile?.name || item.user?.email || 'Usuario no disponible'}</small>
    {Number.isFinite(item.latitude) && Number.isFinite(item.longitude) && (
      <small>Coordenadas: {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}</small>
    )}
    <div className="card-actions">
      {editPath && !deleted && <Link
        className="button button-ghost"
        to={editPath}>Editar</Link>}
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
      {deleted && deletedWithOwner && <small className="hint full-width">Esta ubicación se eliminó junto con la cuenta propietaria. Para restaurarla, utiliza la papelera de usuarios.</small>}
      {deleted && !deletedWithOwner && onRestore && <button
        type="button"
        disabled={busyId === item._id}
        className="button"
        onClick={() => onRestore(item)}>Restaurar</button>}
    </div>
  </article>;
}
