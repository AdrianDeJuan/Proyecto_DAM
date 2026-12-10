import { Link } from 'react-router-dom';
import Carousel from '../../components/Carousel.jsx';
import EntityCard from '../../components/EntityCard.jsx';
import ShopHeader from '../../components/ShopHeader.jsx';
import ShopFooter from '../../components/ShopFooter.jsx';
import useShopHome from '../../hooks/useShopHome.js';
import { ROUTES } from '../../routes/paths.js';

const PRICE_FORMAT = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2
});

function getMainImage(images = []) {
  return images.find((image) => image?.isMain && image?.url)?.url
    || images.find((image) => image?.url)?.url
    || '';
}

function formatProductPrice(product) {
  const priceFrom = Number(product.priceFrom);
  const priceTo = Number(product.priceTo);

  if (!Number.isFinite(priceFrom)) return 'Precio no disponible';
  if (Number.isFinite(priceTo) && priceTo > priceFrom) {
    return `Desde ${PRICE_FORMAT.format(priceFrom)}`;
  }

  return PRICE_FORMAT.format(priceFrom);
}

function HomeLoading() {
  return (
    <div className="shop-home-loading" role="status" aria-live="polite">
      <span className="spinner" />
      <span>Cargando la tienda…</span>
      <div className="shop-loading-row" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="shop-loading-card" key={index} />
        ))}
      </div>
    </div>
  );
}

export default function ShopHomePage() {
  const {
    categories,
    latestProducts,
    loading,
    error,
    reload
  } = useShopHome();

  return (
    <div className="shop-home-page">
      <ShopHeader active="home" />

      <main>
        <section className="shop-hero">
          <div className="shop-container shop-hero-inner">
            <div className="shop-hero-copy">
              <span className="shop-hero-eyebrow">TIENDA REVENDIA</span>
              <h1>Encuentra algo que encaje contigo.</h1>
              <p>
                Explora productos de distintas categorías y descubre nuevas opciones
                en el catálogo de ReVendia.
              </p>
              <div className="shop-hero-actions">
                <a className="shop-primary-action" href="#shop-categories">
                  Explorar categorías
                </a>
                <a className="shop-secondary-action" href="#shop-latest">
                  Ver novedades
                </a>
              </div>
            </div>

            <div className="shop-hero-art" aria-hidden="true">
              <div className="shop-hero-orbit shop-hero-orbit-one" />
              <div className="shop-hero-orbit shop-hero-orbit-two" />
              <div className="shop-hero-monogram">R</div>
              <span className="shop-hero-note shop-hero-note-top">Descubre</span>
              <span className="shop-hero-note shop-hero-note-bottom">ReVendia</span>
            </div>
          </div>
        </section>

        <div className="shop-container shop-home-content">
          {error && (
            <div className="shop-home-error" role="alert">
              <div>
                <strong>No se ha podido cargar la tienda.</strong>
                <p>{error}</p>
              </div>
              <button type="button" onClick={() => reload().catch(() => {})}>
                Reintentar
              </button>
            </div>
          )}

          {loading ? (
            <HomeLoading />
          ) : !error ? (
            <>
              <Carousel
                id="shop-categories"
                title="Explora las categorías"
                description="Encuentra productos por tipo de artículo."
                emptyMessage="Todavía no hay categorías disponibles."
              >
                {categories.map((category) => (
                  <Link
                    key={category._id}
                    to={`${ROUTES.shopProducts}?category=${encodeURIComponent(category.slug)}`}
                    className="shop-home-card-link shop-home-category-link"
                  >
                    <EntityCard
                      className="shop-category-card"
                      imageUrl={getMainImage(category.images)}
                      imageAlt={category.name}
                      eyebrow="Categoría"
                      title={category.name}
                      description={category.description || 'Descubre los productos de esta categoría.'}
                    />
                  </Link>
                ))}
              </Carousel>

              <Carousel
                id="shop-latest"
                title="Productos recientes"
                description="Las últimas incorporaciones al catálogo."
                emptyMessage="Todavía no hay productos disponibles para mostrar."
              >
                {latestProducts.map((product) => (
                  <Link
                    key={product._id}
                    to={ROUTES.shopProductDetails(product.slug)}
                    className="shop-home-card-link shop-home-product-link"
                  >
                    <EntityCard
                      className="shop-product-card"
                      imageUrl={getMainImage(product.images)}
                      imageAlt={product.name}
                      eyebrow={product.category?.name || 'Producto'}
                      title={product.name}
                      description={product.description}
                      details={[
                        {
                          label: 'Vendedor',
                          value: product.seller?.displayName || 'Vendedor'
                        },
                        {
                          label: 'Variantes disponibles',
                          value: product.availableVariantsCount ?? 0
                        }
                      ]}
                      footer={(
                        <strong className="shop-product-price">
                          {formatProductPrice(product)}
                        </strong>
                      )}
                    />
                  </Link>
                ))}
              </Carousel>
            </>
          ) : null}
        </div>
      </main>

      <ShopFooter />
    </div>
  );
}
