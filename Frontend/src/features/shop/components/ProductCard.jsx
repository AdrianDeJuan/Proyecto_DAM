import { Link } from 'react-router-dom';
import EntityCard from '../../../components/EntityCard.jsx';
import { ROUTES } from '../../../routes/paths.js';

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

function formatPrice(product) {
  const from = Number(product.priceFrom);
  const to = Number(product.priceTo);

  if (!Number.isFinite(from)) return 'Precio no disponible';
  if (Number.isFinite(to) && to > from) {
    return `Desde ${PRICE_FORMAT.format(from)}`;
  }
  return PRICE_FORMAT.format(from);
}

export default function ProductCard({ product }) {
  if (!product?.slug) return null;

  return (
    <Link
      to={ROUTES.shopProductDetails(product.slug)}
      className="shop-product-card-link"
      aria-label={`Ver ${product.name}`}
    >
      <EntityCard
        className="shop-list-product-card"
        imageUrl={getMainImage(product.images)}
        imageAlt={product.name}
        eyebrow={product.category?.name || 'Producto'}
        title={product.name}
        description={product.description || 'Descubre este producto en ReVendia.'}
        details={[
          {
            label: 'Vendedor',
            value: product.seller?.displayName || 'Vendedor'
          },
          {
            label: 'Ubicación',
            value: product.location?.city || 'No indicada'
          },
          {
            label: 'Variantes',
            value: product.availableVariantsCount ?? 0
          }
        ]}
        footer={(
          <div className="shop-product-card-footer">
            <strong>{formatPrice(product)}</strong>
            <span>Ver producto <span aria-hidden="true">→</span></span>
          </div>
        )}
      />
    </Link>
  );
}
