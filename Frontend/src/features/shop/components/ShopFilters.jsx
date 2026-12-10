import SearchInput from '../../../components/SearchInput.jsx';
import FilterSelect from '../../../components/FilterSelect.jsx';
import DynamicFilters from './DynamicFilters.jsx';

function countActiveFilters(filters = {}) {
  const standardFilters = [
    filters.search,
    filters.category,
    filters.minPrice,
    filters.maxPrice
  ];

  const standardCount = standardFilters.filter(
    (value) => String(value ?? '').trim() !== ''
  ).length;

  const attributeCount = Object.values(filters.variantAttributes || {}).filter(
    (value) => String(value ?? '').trim() !== ''
  ).length;

  return standardCount + attributeCount;
}

export default function ShopFilters({
  categories = [],
  selectedCategory,
  filters,
  onFilterChange,
  onAttributeChange,
  onClear
}) {
  const activeFilterCount = countActiveFilters(filters);

  return (
    <aside className="shop-filter-panel" aria-label="Filtros del catálogo">
      <div className="shop-filter-panel-heading">
        <div className="shop-filter-panel-title">
          <div>
            <span className="shop-panel-eyebrow">Personaliza tu búsqueda</span>
            <h2>Filtros</h2>
          </div>
          <span
            className="shop-active-filter-count"
            aria-label={`${activeFilterCount} filtros aplicados`}
            aria-live="polite"
            title={`${activeFilterCount} filtros aplicados`}
          >
            {activeFilterCount}
          </span>
        </div>
        <button type="button" className="shop-clear-filters" onClick={onClear}>
          Limpiar
        </button>
      </div>

      <div className="shop-filter-fields">
        <SearchInput
          label="Buscar productos"
          value={filters.search}
          onChange={(value) => onFilterChange('search', value)}
          placeholder="Nombre o descripción..."
        />

        <FilterSelect
          label="Categoría"
          value={filters.category}
          onChange={(value) => onFilterChange('category', value)}
          placeholder="Todas las categorías"
          options={categories.map((category) => ({
            value: category.slug,
            label: category.name
          }))}
        />

        <div className="shop-price-filter">
          <div className="shop-filter-section-heading">
            <h3>Precio</h3>
            <p>Indica un intervalo en euros.</p>
          </div>
          <div className="shop-price-inputs">
            <label className="shop-form-field">
              <span>Mínimo (€)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={filters.minPrice}
                onChange={(event) => onFilterChange('minPrice', event.target.value)}
                placeholder="0"
              />
            </label>
            <label className="shop-form-field">
              <span>Máximo (€)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={filters.maxPrice}
                onChange={(event) => onFilterChange('maxPrice', event.target.value)}
                placeholder="Sin límite"
              />
            </label>
          </div>
        </div>

        {selectedCategory ? (
          <DynamicFilters
            definitions={selectedCategory.variantAttributes || []}
            values={filters.variantAttributes}
            onChange={onAttributeChange}
          />
        ) : (
          <div className="shop-dynamic-filter-hint">
            Selecciona una categoría para ver sus filtros específicos, como color,
            talla o capacidad.
          </div>
        )}
      </div>
    </aside>
  );
}
