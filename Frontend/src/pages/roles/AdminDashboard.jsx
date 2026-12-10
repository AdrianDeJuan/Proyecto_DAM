import { useEffect, useMemo, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import AdminFilterPanel from '../../features/shared/components/admin/AdminFilterPanel';
import { matchesAdminSearch, countActiveAdminFilters } from '../../features/shared/utils/admin-filters';
import { useRoles } from '../../hooks/useRoles';
import RoleCard from '../../features/roles/components/cards/RoleCard';
import { ROUTES } from '../../routes/paths';

const DEFAULT_FILTERS = { search: '', activity: 'all', permission: 'all' };

export default function RoleAdminDashboardPage() {
  const {
    items,
    deletedItems,
    loading,
    error,
    loadDashboard,
    softDelete,
    restore,
    setActive
  } = useRoles();
  const [showDeleted, setShowDeleted] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));
  useEffect(() => {
    loadDashboard().catch(() => { });
  }, [loadDashboard]);
  async function remove(item) {
    if (!window.confirm('¿Mover este registro a la papelera?')) return;
    setBusyId(item._id);
    setFeedback('');
    try {
      await softDelete(item._id);
      setFeedback('Registro movido a la papelera.');
    } catch (err) {
      setFeedback(`Error: ${err.message || 'No se pudo eliminar el registro.'}`);
    } finally {
      setBusyId('');
    }
  }
  async function recover(item) {
    if (!window.confirm('¿Restaurar este registro?')) return;
    setBusyId(item._id);
    setFeedback('');
    try {
      await restore(item._id);
      setFeedback('Registro restaurado.');
    } catch (err) {
      setFeedback(`Error: ${err.message || 'No se pudo restaurar el registro.'}`);
    } finally {
      setBusyId('');
    }
  }
  async function toggle(item, nextValue) {
    setBusyId(item._id);
    setFeedback('');
    try {
      await setActive(item._id, nextValue);
      setFeedback(`Registro ${nextValue ? 'activado' : 'desactivado'}.`);
    } catch (err) {
      setFeedback(`Error: ${err.message || 'No se pudo cambiar la actividad.'}`);
    } finally {
      setBusyId('');
    }
  }

  const activeCount = items.filter((item) => item.isActive !== false).length;
  const inactiveCount = items.length - activeCount;
  const sourceRows = showDeleted ? deletedItems : items;
  const rows = useMemo(() => sourceRows.filter((item) => {
    if (!matchesAdminSearch([item.name, item.description, ...(item.permissions || [])], filters.search)) return false;
    if (filters.activity === 'active' && item.isActive === false) return false;
    if (filters.activity === 'inactive' && item.isActive !== false) return false;
    if (filters.permission !== 'all' && !(item.permissions || []).includes(filters.permission)) return false;
    return true;
  }), [sourceRows, filters]);
  const activeFiltersCount = countActiveAdminFilters(filters);
  const clearFilters = () => setFilters(DEFAULT_FILTERS);
  const permissionOptions = [...new Set(sourceRows.flatMap((item) => item.permissions || []))].sort((a, b) => a.localeCompare(b, 'es'));
  return <section className="admin-dashboard page-enter">
    <header className="admin-page-header">
      <div>
        <p className="eyebrow">ADMINISTRACIÓN</p>
        <h1>Roles</h1>
        <p className="muted">Gestiona los roles y permisos disponibles.</p>
      </div>
      <div className="entity-header-actions">
        <button
          className="button button-ghost"
          type="button"
          onClick={() => loadDashboard().catch(() => { })}
          disabled={loading}>Actualizar</button>
        <Link
          className="button admin-primary-button"
          to={ROUTES.roleNew}>＋ Nuevo rol</Link>
      </div>
    </header>

    <div className="admin-stats-grid">
      <article className="admin-stat-card">
        <span className="admin-stat-icon admin-stat-icon-teal">▦</span>
        <div>
          <p>Total</p>
          <strong>{items.length + deletedItems.length}</strong>
          <small>Registros guardados</small>
        </div>
      </article>

      <article className="admin-stat-card">
        <span className="admin-stat-icon admin-stat-icon-green">✓</span>
        <div>
          <p>Activos</p>
          <strong>{activeCount}</strong>
          <small>No eliminados</small>
        </div>
      </article>

      <article className="admin-stat-card">
        <span className="admin-stat-icon admin-stat-icon-amber">Ⅱ</span>
        <div>
          <p>Inactivos</p>
          <strong>{inactiveCount}</strong>
          <small>No eliminados</small>
        </div>
      </article>

      <article className="admin-stat-card admin-stat-deleted">
        <span className="admin-stat-icon admin-stat-icon-red">⌫</span>
        <div>
          <p>Papelera</p>
          <strong>{deletedItems.length}</strong>
          <small>Eliminados lógicamente</small>
        </div>
      </article>
    </div>

    {feedback && <div
      className={`admin-feedback ${feedback.startsWith('Error:') ? 'admin-feedback-error' : 'admin-feedback-success'}`}
      role="status">
      <span>✓</span>
      <p>{feedback}</p>
      <button
        type="button"
        onClick={() => setFeedback('')}>×</button>
    </div>}

    <ErrorMessage message={error} />

    <div className="entity-list-toolbar">
      <div className="entity-list-tabs">
        <button
          type="button"
          className={!showDeleted ? 'active' : ''}
          onClick={() => setShowDeleted(false)}>Registros <span>{items.length}</span></button>
        <button
          type="button"
          className={showDeleted ? 'active' : ''}
          onClick={() => setShowDeleted(true)}>Papelera <span>{deletedItems.length}</span></button>
      </div>
      <Link
        className="button button-ghost"
        to={ROUTES.roleList}>Ver listado completo</Link>
    </div>

    <AdminFilterPanel
      title="Filtros de roles"
      searchValue={filters.search}
      searchPlaceholder="Nombre, descripción o permiso..."
      onSearchChange={(value) => updateFilter('search', value)}
      activeFilterCount={activeFiltersCount}
      resultCount={rows.length}
      totalCount={sourceRows.length}
      onClear={clearFilters}
    >
      <label className="admin-filter-control">
        <span>Actividad</span>
        <select value={filters.activity} onChange={(event) => updateFilter('activity', event.target.value)}>
          <option value="all">Todas</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
        </select>
      </label>
      <label className="admin-filter-control">
        <span>Permiso</span>
        <select value={filters.permission} onChange={(event) => updateFilter('permission', event.target.value)}>
          <option value="all">Todos los permisos</option>
          {permissionOptions.map((permission) => <option key={permission} value={permission}>{permission}</option>)}
        </select>
      </label>
    </AdminFilterPanel>

    {loading ?
      <Skeleton
        variant="card"
        count={3} /> :
      rows.length === 0 ? <div className="admin-empty card">
        <h2>
          {sourceRows.length > 0 ? 'Sin resultados para estos filtros' : (showDeleted ? 'La papelera está vacía' : 'No hay roles')}
        </h2>
        <p>
          {sourceRows.length > 0
            ? 'No hay registros que coincidan con los filtros seleccionados.'
            : (showDeleted ? 'Los registros eliminados aparecerán aquí.' : 'Todavía no hay registros para gestionar.')}
        </p>
        {sourceRows.length > 0 && <button type="button" className="button button-ghost" onClick={clearFilters}>Limpiar filtros</button>}
        {!showDeleted && sourceRows.length === 0 && <Link
          className="button"
          to={ROUTES.roleNew}>Crear rol</Link>}
      </div> : <div className="admin-entity-grid">
        {rows.map((item) => <RoleCard
          key={item._id}
          item={item}
          busyId={busyId}
          deleted={showDeleted}
          editPath={!showDeleted ? ROUTES.roleEdit(item._id) : undefined}
          onDelete={!showDeleted ? remove : undefined}
          onRestore={showDeleted ? recover : undefined}
          onToggleActive={!showDeleted ? toggle : undefined} />)}
      </div>}
  </section>;
}
