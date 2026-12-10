import { useEffect, useMemo, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import AdminFilterPanel from '../../features/shared/components/admin/AdminFilterPanel';
import { matchesAdminSearch, countActiveAdminFilters } from '../../features/shared/utils/admin-filters';
import { useVariants } from '../../hooks/useVariants';
import VariantCard from '../../features/variants/components/cards/VariantCard';
import { ROUTES } from '../../routes/paths';

const DEFAULT_FILTERS = { search: '', status: 'all', activity: 'all', stock: 'all', minPrice: '', maxPrice: '' };

export default function VariantAdminDashboardPage() {
  const {
    items,
    deletedItems,
    loading,
    error,
    loadDashboard,
    softDelete,
    restore,
    setActive,
    changeStatus: updateVariantStatus
  } = useVariants();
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
  async function changeStatus(item, status) {
    setBusyId(item._id);
    setFeedback('');
    try {
      await updateVariantStatus(item._id, status);
      setFeedback('Estado de la variante actualizado.');
    } catch (err) {
      setFeedback(`Error: ${err.message || 'No se pudo cambiar el estado.'}`);
    } finally {
      setBusyId('');
    }
  }

  const activeCount = items.filter((item) => item.isActive !== false).length;
  const inactiveCount = items.length - activeCount;
  const sourceRows = showDeleted ? deletedItems : items;
  const rows = useMemo(() => sourceRows.filter((item) => {
    const attributeValues = Object.entries(item.attributes || {}).flatMap(([key, value]) => [
      key, typeof value === 'boolean' ? (value ? 'sí' : 'no') : value
    ]);
    if (!matchesAdminSearch([
      item.sku, item.product?.name, item.product?.slug, ...attributeValues
    ], filters.search)) return false;
    if (filters.status !== 'all' && item.status !== filters.status) return false;
    if (filters.activity === 'active' && item.isActive === false) return false;
    if (filters.activity === 'inactive' && item.isActive !== false) return false;
    if (filters.stock === 'available' && Number(item.stock || 0) <= 0) return false;
    if (filters.stock === 'empty' && Number(item.stock || 0) > 0) return false;
    const price = Number(item.price || 0);
    if (filters.minPrice !== '' && price < Number(filters.minPrice)) return false;
    if (filters.maxPrice !== '' && price > Number(filters.maxPrice)) return false;
    return true;
  }), [sourceRows, filters]);
  const activeFiltersCount = countActiveAdminFilters(filters);
  const clearFilters = () => setFilters(DEFAULT_FILTERS);
  return <section className="admin-dashboard page-enter">
    <header className="admin-page-header">
      <div>
        <p className="eyebrow">ADMINISTRACIÓN</p>
        <h1>Variantes</h1>
        <p className="muted">Gestiona SKU, precio, stock y estado de cada variante.</p>
      </div>
      <div className="entity-header-actions">
        <button
          className="button button-ghost"
          type="button"
          onClick={() => loadDashboard().catch(() => { })}
          disabled={loading}>Actualizar</button>
        <Link
          className="button admin-primary-button"
          to={ROUTES.variantNew}>＋ Nueva variante</Link>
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
        to={ROUTES.variantList}>Ver listado completo</Link>
    </div>

    <AdminFilterPanel
      title="Filtros de variantes"
      searchValue={filters.search}
      searchPlaceholder="SKU, producto o atributos..."
      onSearchChange={(value) => updateFilter('search', value)}
      activeFilterCount={activeFiltersCount}
      resultCount={rows.length}
      totalCount={sourceRows.length}
      onClear={clearFilters}
    >
      <label className="admin-filter-control">
        <span>Estado de variante</span>
        <select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
          <option value="all">Todos</option>
          <option value="available">Disponible</option>
          <option value="reserved">Reservada</option>
          <option value="sold">Vendida</option>
        </select>
      </label>
      <label className="admin-filter-control">
        <span>Actividad</span>
        <select value={filters.activity} onChange={(event) => updateFilter('activity', event.target.value)}>
          <option value="all">Todas</option>
          <option value="active">Activas</option>
          <option value="inactive">Inactivas</option>
        </select>
      </label>
      <label className="admin-filter-control">
        <span>Stock</span>
        <select value={filters.stock} onChange={(event) => updateFilter('stock', event.target.value)}>
          <option value="all">Cualquier stock</option>
          <option value="available">Con stock</option>
          <option value="empty">Sin stock</option>
        </select>
      </label>
      <label className="admin-filter-control">
        <span>Precio mínimo (€)</span>
        <input type="number" min="0" step="0.01" value={filters.minPrice} onChange={(event) => updateFilter('minPrice', event.target.value)} placeholder="Sin mínimo" />
      </label>
      <label className="admin-filter-control">
        <span>Precio máximo (€)</span>
        <input type="number" min="0" step="0.01" value={filters.maxPrice} onChange={(event) => updateFilter('maxPrice', event.target.value)} placeholder="Sin máximo" />
      </label>
    </AdminFilterPanel>

    {loading ?
      <Skeleton
        variant="card"
        count={3} /> :
      rows.length === 0 ? <div className="admin-empty card">
        <h2>
          {sourceRows.length > 0 ? 'Sin resultados para estos filtros' : (showDeleted ? 'La papelera está vacía' : 'No hay variantes')}
        </h2>
        <p>
          {sourceRows.length > 0
            ? 'No hay registros que coincidan con los filtros seleccionados.'
            : (showDeleted ? 'Los registros eliminados aparecerán aquí.' : 'Todavía no hay registros para gestionar.')}
        </p>
        {sourceRows.length > 0 && <button type="button" className="button button-ghost" onClick={clearFilters}>Limpiar filtros</button>}
        {!showDeleted && sourceRows.length === 0 && <Link
          className="button"
          to={ROUTES.variantNew}>Crear variante</Link>}
      </div> : <div className="admin-entity-grid">
        {rows.map((item) => <VariantCard
          key={item._id}
          item={item}
          busyId={busyId}
          deleted={showDeleted}
          editPath={!showDeleted ? ROUTES.variantEdit(item._id) : undefined}
          onDelete={!showDeleted ? remove : undefined}
          onRestore={showDeleted ? recover : undefined}
          onToggleActive={!showDeleted ? toggle : undefined}
          onStatusChange={changeStatus} />)}
      </div>}
  </section>;
}
