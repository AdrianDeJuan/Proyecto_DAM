import { Link } from 'react-router-dom';
export default function SellerCard({
  item,
  editPath,
  deleted = false,
  onDelete,
  onRestore,
  onToggleActive,
  busyId
}) {
  const ownerAccountDeleted = Boolean(item.user?.deletedAt);

  return <article className={`card admin-entity-card${deleted ? ' admin-row-deleted' : ''}`}>
    <div className="admin-entity-card-head">
      <div>
        <p className="eyebrow">VENDEDOR</p>
        <h2>
          {item.displayName || item.user?.name || 'Vendedor'}
        </h2>
      </div>
      <span className={deleted ?
        'deleted-state-pill' :
        item.isActive === false ? 'deleted-status-value' : 'visible-state-pill'}>
        {deleted ?
          'Eliminado' :
          item.isActive === false ? 'Inactivo' : 'Activo'}
      </span>
    </div>
    <p>{item.user?.email || 'Sin email asociado'}</p>
    <small>Nivel: {item.trustLevel || 'nuevo'} · Confianza: {item.trustScore ?? 100}/100 · Ventas: {item.totalSales ?? 0}</small>
    <small>Verificado: {item.isVerified ? 'Sí' : 'No'}</small>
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
      {deleted && ownerAccountDeleted && <small className="hint full-width">Este perfil se eliminó junto con su cuenta. Para restaurarlo, utiliza la papelera de usuarios.</small>}
      {deleted && !ownerAccountDeleted && onRestore && <button
        type="button"
        disabled={busyId === item._id}
        className="button"
        onClick={() => onRestore(item)}>Restaurar</button>}
    </div>
  </article>;
}
