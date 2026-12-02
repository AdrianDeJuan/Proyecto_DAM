import { Link } from 'react-router-dom';
export default function UserCard({
  item,
  editPath,
  deleted = false,
  onDelete,
  onRestore,
  onToggleActive,
  busyId
}) {
  const roles = Array.isArray(item.roles) ? item.roles : (item.role ? [item.role] : []);
  const roleLabels = roles.map((role) => role?.name || role).filter(Boolean).map((role) => ({ admin: 'Administrador', buyer: 'Comprador', seller: 'Vendedor' }[String(role).toLowerCase()] || role));

  return <article className={`card admin-entity-card${deleted ? ' admin-row-deleted' : ''}`}>
    <div className="admin-entity-card-head">
      <div>
        <p className="eyebrow">USUARIO</p>
        <h2>{item.name}</h2>
      </div>
      <span className={deleted ?
        'deleted-state-pill' :
        item.isActive === false || item.status !== 'active' ? 'deleted-status-value' : 'visible-state-pill'}>
        {deleted ? 'Eliminado' : item.status || 'Sin estado'}
      </span>
    </div>
    <p>{item.email}</p>
    <small>{item.phone || 'Sin teléfono'} · {roleLabels.join(' + ') || 'Sin rol'} · {item.location?.city || 'Sin ubicación'}</small>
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
      {deleted && onRestore && <button
        type="button"
        disabled={busyId === item._id}
        className="button"
        onClick={() => onRestore(item)}>Restaurar</button>}
    </div>
  </article>;
}
