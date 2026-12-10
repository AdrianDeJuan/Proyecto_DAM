import { useState } from 'react';
import { Link } from 'react-router-dom';
import FilterSelect from '../../components/FilterSelect.jsx';
import Pagination from '../../components/Pagination.jsx';
import ShopFooter from '../../components/ShopFooter.jsx';
import ShopHeader from '../../components/ShopHeader.jsx';
import useShopProducts from '../../hooks/useShopProducts.js';
import { ROUTES } from '../../routes/paths.js';
import ProductGrid from '../../features/shop/components/ProductGrid.jsx';
import ShopFilters from '../../features/shop/components/ShopFilters.jsx';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Más recientes' },
  { value: 'oldest', label: 'Más antiguos' },
  { value: 'name_asc', label: 'Nombre: A-Z' },
  { value: 'name_desc', label: 'Nombre: Z-A' },
  { value: 'price_asc', label: 'Precio: menor a mayor' },
  { value: 'price_desc', label: 'Precio: mayor a menor' }
];

function ProductGridLoading() {
  return (
    <div className="shop-product-grid-loading" role="status" aria-live="polite">
      <span className="spinner" />
      <span>Cargando productos…</span>
      <div className="shop-product-grid-skeletons" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <div className="shop-product-skeleton" key={index} />
        ))}
      </div>
    </div>
  );
}

export default function ShopCatalogPage() {
  const [view, setView] = useState('grid');
  const {
    products,
    categories,
    selectedCategory,
    filters,
    pagination,
    loading,
    error,
    categoriesError,
    updateFilter,
    updateAttribute,
    goToPage,
    clearFilters,
    reload
  } = useShopProducts();

  return (
    <div className="shop-home-page shop-catalog-page">
      <ShopHeader active="catalog" />

      <main className="shop-container shop-page-main">
        <div className="shop-page-intro">
          <div>
            <span className="shop-panel-eyebrow">CATÁLOGO REVENDIA</span>
            <h1>Explora nuestros productos</h1>
            <p>Busca, compara y encuentra la opción que mejor encaja contigo.</p>
          </div>
          <Link to={ROUTES.shopHome} className="shop-back-link">← Volver al inicio</Link>
        </div>

        <div className="shop-catalog-layout">
          <ShopFilters
            categories={categories}
            selectedCategory={selectedCategory}
            filters={filters}
            onFilterChange={updateFilter}
            onAttributeChange={updateAttribute}
            onClear={clearFilters}
          />

          <section className="shop-catalog-results" aria-label="Resultados del catálogo">
            <div className="shop-results-toolbar">
              <div>
                <h2>Productos</h2>
                <p>
                  {loading
                    ? 'Buscando productos…'
                    : `${pagination.total} ${pagination.total === 1 ? 'producto encontrado' : 'productos encontrados'}`}
                </p>
              </div>
              <div className="shop-results-controls">
                <div className="shop-results-sort">
                  <FilterSelect
                    label="Ordenar por"
                    value={filters.sort}
                    onChange={(value) => updateFilter('sort', value || 'newest')}
                    options={SORT_OPTIONS}
                  />
                </div>

                <div className="shop-view-toggle" role="group" aria-label="Vista de productos">
                  <button
                    type="button"
                    className={view === 'grid' ? 'is-active' : ''}
                    aria-label="Mostrar productos en cuadrícula"
                    aria-pressed={view === 'grid'}
                    title="Vista de cuadrícula"
                    onClick={() => setView('grid')}
                  >
                    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                      <rect x="2.5" y="2.5" width="6" height="6" rx="1" />
                      <rect x="11.5" y="2.5" width="6" height="6" rx="1" />
                      <rect x="2.5" y="11.5" width="6" height="6" rx="1" />
                      <rect x="11.5" y="11.5" width="6" height="6" rx="1" />
                    </svg>
                    <span>Grid</span>
                  </button>
                  <button
                    type="button"
                    className={view === 'list' ? 'is-active' : ''}
                    aria-label="Mostrar productos en lista"
                    aria-pressed={view === 'list'}
                    title="Vista de lista"
                    onClick={() => setView('list')}
                  >
                    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                      <circle cx="3" cy="5" r="1" />
                      <circle cx="3" cy="10" r="1" />
                      <circle cx="3" cy="15" r="1" />
                      <path d="M7 5h10M7 10h10M7 15h10" />
                    </svg>
                    <span>Lista</span>
                  </button>
                </div>
              </div>
            </div>

            {categoriesError && (
              <div className="shop-inline-notice" role="status">
                No se han podido cargar las categorías. Los productos siguen disponibles,
                pero no podrás filtrar por categoría hasta recuperar la conexión.
              </div>
            )}

            {error ? (
              <div className="shop-page-error" role="alert">
                <div>
                  <strong>No se ha podido cargar el catálogo.</strong>
                  <p>{error}</p>
                </div>
                <button type="button" onClick={reload}>Reintentar</button>
              </div>
            ) : loading ? (
              <ProductGridLoading />
            ) : (
              <>
                <ProductGrid products={products} view={view} />
                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={goToPage}
                />
              </>
            )}
          </section>
        </div>
      </main>

      <ShopFooter />
    </div>
  );
}
