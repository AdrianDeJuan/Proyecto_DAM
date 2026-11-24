import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../../../routes/paths';

const STATUS_LABELS = {
  available: 'Disponible',
  reserved: 'Reservado',
  sold: 'Vendido',
  draft: 'Borrador'
};

const priceFormat = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2
});

export default function ProductCard({ product, onDelete }) {
  const variants = product.variants || [];
  const availableVariants = variants.filter((variant) => (
    variant.isActive !== false && variant.status === 'available'
  ));
  const lowestPrice = availableVariants.length
    ? Math.min(...availableVariants.map((variant) => Number(variant.price) || 0))
    : null;
  const totalStock = availableVariants.reduce((total, variant) => total + (Number(variant.stock) || 0), 0);
  const imageUrl = product.images?.find((item) => item?.isMain && item?.url)?.url
    || product.images?.find((item) => item?.url)?.url
    || '';
  const [imageUnavailable, setImageUnavailable] = useState(false);

  useEffect(() => {
    setImageUnavailable(false);
  }, [imageUrl]);

  const hasImage = Boolean(imageUrl) && !imageUnavailable;
  const category = product.category?.name || 'Sin categoría';
  const seller = product.seller?.displayName || product.seller?.user?.name || 'Sin vendedor';
  const location = product.location
    ? [product.location.city, product.location.street].filter(Boolean).join(', ')
    : 'Sin ubicación';
  const statusLabel = STATUS_LABELS[product.status] || product.status || 'Sin estado';

  return (
    <article className={`card product-card ${hasImage ? 'has-image' : 'no-image'}`}>
      {hasImage && (
        <div className="product-media">
          <img
            src={imageUrl}
            alt={product.name}
            onError={() => setImageUnavailable(true)}
          />
          <span className={`status status-${product.status}`}>
            {statusLabel}
          </span>
        </div>
      )}

      <div className="product-content">
        <div className="product-topline">
          <div className="product-heading-meta">
            <span className="category">{category}</span>
            {!hasImage && (
              <span className={`status status-${product.status} product-status-inline`}>
                {statusLabel}
              </span>
            )}
          </div>
          <strong className="price">
            {lowestPrice === null ? 'Sin variantes' : `Desde ${priceFormat.format(lowestPrice)}`}
          </strong>
        </div>
        <h2>{product.name}</h2>
        <p>{product.description || 'Sin descripción.'}</p>
        <div className="seller">Vendido por <strong>{seller}</strong></div>
        <div className="product-extra-info">
          <span>Variantes: <strong>{variants.length}</strong></span>
          <span>Stock total: <strong>{totalStock}</strong></span>
          <span>Ubicación: <strong>{location}</strong></span>
        </div>
        <div className="card-actions">
          <Link className="button" to={ROUTES.productDetail(product._id)}>Ver producto</Link>
          <Link className="button button-ghost" to={ROUTES.productEdit(product._id)}>Editar</Link>
          <button className="button button-danger" type="button" onClick={() => onDelete(product)}>Eliminar</button>
        </div>
      </div>
    </article>
  );
}
