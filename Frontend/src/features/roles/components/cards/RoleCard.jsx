import { Link } from 'react-router-dom';
export default function RoleCard({
  item,
  editPath,
  deleted = false,
  onDelete,
  onRestore,
  onToggleActive,
  busyId
}) {
  return <article className={`card admin-entity-card${deleted ? ' admin-row-deleted' : ''}`}>
    <div className="admin-entity-card-head">
      <div>
        <p className="eyebrow">ROL</p>
        <h2>{item.name}</h2>
      </div>
      <span className={deleted ?
        'deleted-state-pill' :
        item.isActive === false ? 'deleted-status-value' : 'visible-state-pill'}>
        {deleted ?
          'Eliminado' :
          item.isActive === false ? 'Inactivo' : 'Activo'}
      </span>
    </div>
    <p>{item.description || 'Sin descripción.'}</p>
    <small>{item.permissions?.length || 0} permiso(s)</small>
    {item.permissions?.length > 0 && <div className="entity-tags">
      {item.permissions.slice(0, 5).map((permission) => <span key={permission}>{permission}</span>)}
    </div>}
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
