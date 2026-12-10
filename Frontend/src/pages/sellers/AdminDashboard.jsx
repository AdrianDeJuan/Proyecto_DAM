import { useEffect, useMemo, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import AdminFilterPanel from '../../features/shared/components/admin/AdminFilterPanel';
import { matchesAdminSearch, countActiveAdminFilters } from '../../features/shared/utils/admin-filters';
import { useSellers } from '../../hooks/useSellers';
import SellerCard from '../../features/sellers/components/cards/SellerCard';
import { ROUTES } from '../../routes/paths';

const DEFAULT_FILTERS = { search: '', trustLevel: 'all', verified: 'all', activity: 'all' };

export default function SellerAdminDashboardPage() {
  const {
    items,
    deletedItems,
    loading,
    error,
    loadDashboard,
    restore
  } = useSellers();
  const [showDeleted, setShowDeleted] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));
  useEffect(() => {
    loadDashboard().catch(() => { });
  }, [loadDashboard]);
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


  const activeCount = items.filter((item) => item.isActive !== false).length;
  const inactiveCount = items.length - activeCount;
  const sourceRows = showDeleted ? deletedItems : items;
  const rows = useMemo(() => sourceRows.filter((item) => {
    if (!matchesAdminSearch([
      item.displayName, item.bio, item.user?.name, item.user?.profile?.name,
      item.user?.phone, item.user?.profile?.phone, item.user?.email
    ], filters.search)) return false;
    if (filters.trustLevel !== 'all' && item.trustLevel !== filters.trustLevel) return false;
    if (filters.verified === 'yes' && !item.isVerified) return false;
    if (filters.verified === 'no' && item.isVerified) return false;
    if (filters.activity === 'active' && item.isActive === false) return false;
    if (filters.activity === 'inactive' && item.isActive !== false) return false;
    return true;
  }), [sourceRows, filters]);
  const activeFiltersCount = countActiveAdminFilters(filters);
  const clearFilters = () => setFilters(DEFAULT_FILTERS);
  return <section className="admin-dashboard page-enter">
    <header className="admin-page-header">
      <div>
        <p className="eyebrow">ADMINISTRACIÓN</p>
        <h1>Vendedores</h1>
        <p className="muted">Gestiona los perfiles comerciales. Para eliminar un vendedor, utiliza la gestión de usuarios; así también se eliminan sus ubicaciones.</p>
      </div>
      <div className="entity-header-actions">
        <button
          className="button button-ghost"
          type="button"
          onClick={() => loadDashboard().catch(() => { })}
          disabled={loading}>Actualizar</button>
        <Link
          className="button admin-primary-button"
          to={ROUTES.sellerNew}>＋ Nuevo vendedor</Link>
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
        to={ROUTES.sellerList}>Ver listado completo</Link>
    </div>

    <AdminFilterPanel
      title="Filtros de vendedores"
      searchValue={filters.search}
      searchPlaceholder="Nombre comercial, titular, email o biografía..."
      onSearchChange={(value) => updateFilter('search', value)}
      activeFilterCount={activeFiltersCount}
      resultCount={rows.length}
      totalCount={sourceRows.length}
      onClear={clearFilters}
    >
      <label className="admin-filter-control">
        <span>Nivel de confianza</span>
        <select value={filters.trustLevel} onChange={(event) => updateFilter('trustLevel', event.target.value)}>
          <option value="all">Todos los niveles</option>
          <option value="nuevo">Nuevo</option>
          <option value="verificado">Verificado</option>
          <option value="vendedor_confiable">Vendedor confiable</option>
          <option value="top_vendedor">Top vendedor</option>
        </select>
      </label>
      <label className="admin-filter-control">
        <span>Verificación</span>
        <select value={filters.verified} onChange={(event) => updateFilter('verified', event.target.value)}>
          <option value="all">Todos</option>
          <option value="yes">Verificados</option>
          <option value="no">No verificados</option>
        </select>
      </label>
      <label className="admin-filter-control">
        <span>Actividad</span>
        <select value={filters.activity} onChange={(event) => updateFilter('activity', event.target.value)}>
          <option value="all">Todos</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
        </select>
      </label>
    </AdminFilterPanel>

    {loading ?
      <Skeleton
        variant="card"
        count={3} /> :
      rows.length === 0 ? <div className="admin-empty card">
        <h2>
          {sourceRows.length > 0 ? 'Sin resultados para estos filtros' : (showDeleted ? 'La papelera está vacía' : 'No hay vendedores')}
        </h2>
        <p>
          {sourceRows.length > 0
            ? 'No hay registros que coincidan con los filtros seleccionados.'
            : (showDeleted ? 'Los registros eliminados aparecerán aquí.' : 'Todavía no hay registros para gestionar.')}
        </p>
        {sourceRows.length > 0 && <button type="button" className="button button-ghost" onClick={clearFilters}>Limpiar filtros</button>}
        {!showDeleted && sourceRows.length === 0 && <Link
          className="button"
          to={ROUTES.sellerNew}>Crear vendedor</Link>}
      </div> : <div className="admin-entity-grid">
        {rows.map((item) => <SellerCard
          key={item._id}
          item={item}
          busyId={busyId}
          deleted={showDeleted}
          editPath={!showDeleted ? ROUTES.sellerEdit(item._id) : undefined}
          onRestore={showDeleted ? recover : undefined} />)}
      </div>}
  </section>;
}
