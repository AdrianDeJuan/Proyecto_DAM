import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ShopFooter from '../../components/ShopFooter.jsx';
import ShopHeader from '../../components/ShopHeader.jsx';
import useShopProduct from '../../hooks/useShopProduct.js';
import { ROUTES } from '../../routes/paths.js';
import ProductGallery from '../../features/shop/components/ProductGallery.jsx';
import VariantSelector from '../../features/shop/components/VariantSelector.jsx';
import ProductAssistant from '../../features/shop/components/ProductAssistant.jsx';

const PRICE_FORMAT = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2
});

function ProductDetailLoading() {
  return (
    <div className="shop-detail-loading" role="status" aria-live="polite">
      <span className="spinner" />
      <span>Cargando producto…</span>
    </div>
  );
}

function ProductAttributeList({ definitions = [], values = {} }) {
  const attributes = definitions.filter((definition) => (
    values[definition.key] !== undefined && values[definition.key] !== null && values[definition.key] !== ''
  ));

  if (!attributes.length) return null;

  return (
    <dl className="shop-product-attributes">
      {attributes.map((definition) => (
        <div key={definition.key}>
          <dt>{definition.label}</dt>
          <dd>{String(values[definition.key])}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function ShopDetails() {
  const { slug } = useParams();
  const { product, loading, error, reload } = useShopProduct(slug);
  const variants = product?.variants || [];
  const [selectedVariantId, setSelectedVariantId] = useState('');

  useEffect(() => {
    setSelectedVariantId(variants[0]?._id || '');
  }, [product?._id]);

  const selectedVariant = useMemo(() => (
    variants.find((variant) => String(variant._id) === String(selectedVariantId))
      || variants[0]
      || null
  ), [variants, selectedVariantId]);

  if (loading) {
    return (
      <div className="shop-home-page shop-detail-page">
        <ShopHeader />
        <main className="shop-container shop-page-main"><ProductDetailLoading /></main>
        <ShopFooter />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="shop-home-page shop-detail-page">
        <ShopHeader />
        <main className="shop-container shop-page-main">
          <div className="shop-page-error shop-detail-error" role="alert">
            <div>
              <strong>No se ha podido mostrar el producto.</strong>
              <p>{error || 'Producto no encontrado o no disponible.'}</p>
            </div>
            <div className="shop-error-actions">
              <button type="button" onClick={reload}>Reintentar</button>
              <Link to={ROUTES.shopProducts} className="shop-back-link">Volver al catálogo</Link>
            </div>
          </div>
        </main>
        <ShopFooter />
      </div>
    );
  }

  const galleryImages = selectedVariant?.images?.length
    ? selectedVariant.images
    : product.images || [];
  const productDefinitions = product.category?.productAttributes || [];
  const variantDefinitions = product.category?.variantAttributes || [];
  const price = Number(selectedVariant?.price);
  const stock = Number(selectedVariant?.stock || 0);

  return (
    <div className="shop-home-page shop-detail-page">
      <ShopHeader />

      <main className="shop-container shop-page-main">
        <Link to={ROUTES.shopProducts} className="shop-back-link">
          ← Volver al catálogo
        </Link>

        <div className="shop-product-detail-layout">
          <ProductGallery
            key={`${product._id}-${selectedVariant?._id || 'product'}`}
            images={galleryImages}
            productName={product.name}
          />

          <section className="shop-product-detail-info">
            <div className="shop-product-detail-heading">
              {product.category?.name && (
                <span className="shop-panel-eyebrow">{product.category.name}</span>
              )}
              <h1>{product.name}</h1>
              <p className="shop-product-meta">
                {product.seller?.displayName || 'Vendedor'}
                {product.location?.city ? ` · ${product.location.city}` : ''}
              </p>
            </div>

            <div className="shop-product-detail-description">
              <h2>Descripción</h2>
              <p>{product.description || 'No hay una descripción disponible para este producto.'}</p>
            </div>

            <div className="shop-product-detail-section">
              <h2>Características del producto</h2>
              <ProductAttributeList
                definitions={productDefinitions}
                values={product.attributes || {}}
              />
            </div>

            {variants.length > 0 && (
              <div className="shop-product-detail-section">
                <div className="shop-detail-section-heading">
                  <h2>Selecciona tu variante</h2>
                  <span>{variants.length} disponibles</span>
                </div>
                <VariantSelector
                  variants={variants}
                  definitions={variantDefinitions}
                  selectedVariant={selectedVariant}
                  onSelect={(variant) => setSelectedVariantId(variant._id)}
                />
              </div>
            )}

            {selectedVariant && (
              <div className="shop-selected-variant-summary">
                <div className="shop-selected-variant-price">
                  <span>Precio</span>
                  <strong>{Number.isFinite(price) ? PRICE_FORMAT.format(price) : 'No disponible'}</strong>
                </div>
                <div className="shop-selected-variant-stock">
                  <span className={stock > 0 ? 'is-available' : 'is-unavailable'}>
                    {stock > 0 ? 'Disponible' : 'Sin stock'}
                  </span>
                  <small>{stock} {stock === 1 ? 'unidad' : 'unidades'} disponibles</small>
                </div>
                <small className="shop-selected-variant-sku">SKU: {selectedVariant.sku}</small>
              </div>
            )}

            <div className="shop-future-purchase-note">
              <strong>Compra próximamente</strong>
              <p>La selección de variantes y la consulta de disponibilidad están preparadas. El carrito y los pedidos todavía están en desarrollo.</p>
            </div>

            {product.seller?.bio && (
              <div className="shop-seller-summary">
                <h2>Sobre el vendedor</h2>
                <p>{product.seller.bio}</p>
                {product.seller.isVerified && <span>Vendedor verificado</span>}
              </div>
            )}
          </section>
        </div>

        <ProductAssistant product={product} />
      </main>

      <ShopFooter />
    </div>
  );
}
