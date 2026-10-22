import { Link } from 'react-router-dom';
import { ROUTES } from '../routes/paths';

const statusLabels = {
  available: 'Disponible',
  reserved: 'Reservado',
  sold: 'Vendido'
};

export default function ProductCard({ product, onDelete }) {
  const image = product.images?.[0];

  return (
    <article className="card product-card">
      <div className="product-media">
        {image ? <img src={image} alt={product.name} /> : <div className="product-placeholder">◎</div>}
        <span className={`status status-${product.status}`}>
          {statusLabels[product.status] || product.status}
        </span>
      </div>

      <div className="product-content">
        <div className="product-topline">
          <span className="category">{product.category}</span>
          <strong className="price">
            {Number(product.price).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
          </strong>
        </div>

        <h2>{product.name}</h2>
        <p>{product.description || 'Sin descripción.'}</p>
        <div className="seller">Vendido por <strong>{product.seller}</strong></div>

        <div className="card-actions">
          <Link className="button button-secondary" to={ROUTES.productDetails(product._id)}>Ver detalle</Link>
          <Link className="button button-ghost" to={ROUTES.productEdit(product._id)}>Editar</Link>
          <button className="button button-danger" onClick={() => onDelete(product)}>Soft delete</button>
        </div>
      </div>
    </article>
  );
}
