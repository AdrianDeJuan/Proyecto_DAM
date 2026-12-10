export default function AdminFilterPanel({
  title = 'Filtros',
  searchValue,
  searchPlaceholder = 'Buscar...',
  onSearchChange,
  activeFilterCount = 0,
  resultCount = 0,
  totalCount = 0,
  onClear,
  children
}) {
  return (
    <section className="admin-filter-panel card" aria-label={title}>
      <div className="admin-filter-panel-header">
        <div>
          <div className="admin-filter-title-row">
            <h2>{title}</h2>
            <span className="admin-filter-count">
              {activeFilterCount} {activeFilterCount === 1 ? 'filtro' : 'filtros'} aplicados
            </span>
          </div>
          <p>Mostrando {resultCount} de {totalCount} registros</p>
        </div>
        {activeFilterCount > 0 && (
          <button type="button" className="button button-ghost" onClick={onClear}>
            Limpiar filtros
          </button>
        )}
      </div>

      <div className="admin-filter-grid">
        <label className="admin-filter-control admin-filter-search">
          <span>Buscar</span>
          <input
            type="search"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder}
          />
        </label>
        {children}
      </div>
    </section>
  );
}
