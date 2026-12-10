import { useEffect, useMemo, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import AdminFilterPanel from '../../features/shared/components/admin/AdminFilterPanel';
import { matchesAdminSearch, countActiveAdminFilters } from '../../features/shared/utils/admin-filters';
import { useCategories } from '../../hooks/useCategories';
import CategoryCard from '../../features/categories/components/cards/CategoryCard';
import { ROUTES } from '../../routes/paths';

const DEFAULT_FILTERS = { search: '', activity: 'all', attributes: 'all' };

export default function CategoryAdminDashboardPage() {
  const {
    items,
    deletedItems,
    loading,
    error,
    loadDashboard,
    softDelete,
    restore,
    setActive
  } = useCategories();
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
    if (!matchesAdminSearch([item.name, item.slug, item.description], filters.search)) return false;
    if (filters.activity === 'active' && item.isActive === false) return false;
    if (filters.activity === 'inactive' && item.isActive !== false) return false;

    const hasProduct = (item.productAttributes || []).length > 0;
    const hasVariant = (item.variantAttributes || []).length > 0;
    if (filters.attributes === 'product' && !hasProduct) return false;
    if (filters.attributes === 'variant' && !hasVariant) return false;
    if (filters.attributes === 'both' && !(hasProduct && hasVariant)) return false;
    if (filters.attributes === 'none' && (hasProduct || hasVariant)) return false;
    return true;
  }), [sourceRows, filters]);
  const activeFiltersCount = countActiveAdminFilters(filters);
  const clearFilters = () => setFilters(DEFAULT_FILTERS);
  return <section className="admin-dashboard page-enter">
    <header className="admin-page-header">
      <div>
        <p className="eyebrow">ADMINISTRACIÓN</p>
        <h1>Categorías</h1>
        <p className="muted">Gestiona las categorías del catálogo.</p>
      </div>
      <div className="entity-header-actions">
        <button
          className="button button-ghost"
          type="button"
          onClick={() => loadDashboard().catch(() => { })}
          disabled={loading}>Actualizar</button>
        <Link
          className="button admin-primary-button"
          to={ROUTES.categoryNew}>＋ Nueva categoría</Link>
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
        to={ROUTES.categoryList}>Ver listado completo</Link>
    </div>

    <AdminFilterPanel
      title="Filtros de categorías"
      searchValue={filters.search}
      searchPlaceholder="Nombre, slug o descripción..."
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
          <option value="active">Activas</option>
          <option value="inactive">Inactivas</option>
        </select>
      </label>
      <label className="admin-filter-control">
        <span>Atributos dinámicos</span>
        <select value={filters.attributes} onChange={(event) => updateFilter('attributes', event.target.value)}>
          <option value="all">Cualquier configuración</option>
          <option value="product">Con atributos de producto</option>
          <option value="variant">Con atributos de variante</option>
          <option value="both">Con ambos tipos</option>
          <option value="none">Sin atributos dinámicos</option>
        </select>
      </label>
    </AdminFilterPanel>

    {loading ?
      <Skeleton
        variant="card"
        count={3} /> :
      rows.length === 0 ? <div className="admin-empty card">
        <h2>
          {sourceRows.length > 0 ? 'Sin resultados para estos filtros' : (showDeleted ? 'La papelera está vacía' : 'No hay categorías')}
        </h2>
        <p>
          {sourceRows.length > 0
            ? 'No hay registros que coincidan con los filtros seleccionados.'
            : (showDeleted ? 'Los registros eliminados aparecerán aquí.' : 'Todavía no hay registros para gestionar.')}
        </p>
        {sourceRows.length > 0 && <button type="button" className="button button-ghost" onClick={clearFilters}>Limpiar filtros</button>}
        {!showDeleted && sourceRows.length === 0 && <Link
          className="button"
          to={ROUTES.categoryNew}>Crear categoría</Link>}
      </div> : <div className="admin-entity-grid">
        {rows.map((item) => <CategoryCard
          key={item._id}
          item={item}
          busyId={busyId}
          deleted={showDeleted}
          editPath={!showDeleted ? ROUTES.categoryEdit(item._id) : undefined}
          onDelete={!showDeleted ? remove : undefined}
          onRestore={showDeleted ? recover : undefined}
          onToggleActive={!showDeleted ? toggle : undefined} />)}
      </div>}
  </section>;
}
