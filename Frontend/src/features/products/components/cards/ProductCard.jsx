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
  const image = product.images?.[0]?.url;
  const category = product.category?.name || 'Sin categoría';
  const seller = product.seller?.displayName || product.seller?.user?.name || 'Sin vendedor';
  const location = product.location
    ? [product.location.city, product.location.street].filter(Boolean).join(', ')
    : 'Sin ubicación';

  return (
    <article className="card product-card">
      <div className="product-media">
        {image ? <img src={image} alt={product.name} /> : <div className="product-placeholder">◎</div>}
        <span className={`status status-${product.status}`}>
          {STATUS_LABELS[product.status] || product.status}
        </span>
      </div>
      <div className="product-content">
        <div className="product-topline">
          <span className="category">{category}</span>
          <strong className="price">{lowestPrice === null ? 'Sin variantes' : `Desde ${priceFormat.format(lowestPrice)}`}</strong>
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
