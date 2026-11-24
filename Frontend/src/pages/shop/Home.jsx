import { Link } from 'react-router-dom';
import Carousel from '../../components/Carousel.jsx';
import EntityCard from '../../components/EntityCard.jsx';
import useShopHome from '../../hooks/useShopHome.js';
import { ROUTES } from '../../routes/paths.js';
import { useAppContext } from '../../context/AppContext.jsx';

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

export default function Home() {
  const { currentUser, isAuthenticated, authLoading } = useAppContext();
  const isAdmin = isAuthenticated
    && String(currentUser?.role || '').toLowerCase() === 'admin';
  const profileName = currentUser?.profile?.name || currentUser?.email || 'Mi perfil';
  const profileAvatar = currentUser?.profile?.avatar?.url || '';
  const profileInitials = String(profileName).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('es-ES') || 'U';

  const {
    categories,
    latestProducts,
    loading,
    error,
    reload
  } = useShopHome();

  return (
    <div className="shop-home-page">
      <header className="shop-site-header">
        <div className="shop-container shop-site-header-inner">
          <Link to={ROUTES.shopHome} className="shop-brand" aria-label="ReVendia, inicio">
            <span className="shop-brand-mark">R</span>
            <span>ReVendia</span>
          </Link>

          <nav className="shop-site-navigation" aria-label="Navegación de la tienda">
            <a href="#shop-categories">Categorías</a>
            <a href="#shop-latest">Novedades</a>
          </nav>

          {authLoading ? (
            <span className="shop-auth-status" aria-live="polite">
              Comprobando sesión…
            </span>
          ) : isAuthenticated ? (
            <div className="shop-account-actions">
              <Link to={ROUTES.profile} className="shop-profile-link">
                <span className="shop-profile-avatar" aria-hidden="true">
                  {profileAvatar ? <img src={profileAvatar} alt="" /> : profileInitials}
                </span>
                <span>Mi perfil</span>
              </Link>
              {isAdmin && (
                <Link to={ROUTES.adminProducts} className="shop-dashboard-link">
                  Ir al dashboard
                </Link>
              )}
            </div>
          ) : (
            <div className="shop-guest-actions">
              <Link to={ROUTES.register} className="shop-register-link">
                Registrarse
              </Link>
              <Link to={ROUTES.login} className="shop-login-link">
                Iniciar sesión
              </Link>
            </div>
          )}
        </div>
      </header>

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
                  <EntityCard
                    key={category._id}
                    className="shop-category-card"
                    imageUrl={getMainImage(category.images)}
                    imageAlt={category.name}
                    eyebrow="Categoría"
                    title={category.name}
                    description={category.description || 'Descubre los productos de esta categoría.'}
                  />
                ))}
              </Carousel>

              <Carousel
                id="shop-latest"
                title="Productos recientes"
                description="Las últimas incorporaciones al catálogo."
                emptyMessage="Todavía no hay productos disponibles para mostrar."
              >
                {latestProducts.map((product) => (
                  <EntityCard
                    key={product._id}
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
                ))}
              </Carousel>
            </>
          ) : null}
        </div>
      </main>

      <footer className="shop-site-footer">
        <div className="shop-container shop-site-footer-inner">
          <span>© {new Date().getFullYear()} ReVendia</span>
          <span>Descubre el catálogo de ReVendia.</span>
        </div>
      </footer>
    </div>
  );
}
