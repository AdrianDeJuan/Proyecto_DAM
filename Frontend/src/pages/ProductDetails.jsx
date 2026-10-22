import { Link, useNavigate, useParams } from 'react-router-dom';
import Loading from '../components/Loading';
import { useProduct } from '../hooks/useProduct';
import { useProducts } from '../hooks/useProducts';
import { ROUTES } from '../routes/paths';

const statusLabels = { available: 'Disponible', reserved: 'Reservado', sold: 'Vendido' };

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { product, loading, error } = useProduct(id);
  const { softDeleteProduct } = useProducts();

  async function remove() {
    if (!window.confirm('¿Marcar este producto como eliminado? Podrás restaurarlo desde el dashboard.')) return;
    try {
      await softDeleteProduct(id);
      navigate(ROUTES.adminProducts, { state: { showDeleted: true } });
    } catch (err) {
      window.alert(err.message);
    }
  }

  if (loading) return <Loading />;
  if (error) return <div className="alert error"><span>{error}</span><Link to={ROUTES.products}>Volver al listado</Link></div>;
  if (!product) return null;

  return (
    <section className="detail-page">
      <Link className="back-link" to={ROUTES.products}>← Volver a productos</Link>

      <div className="detail-hero card">
        <div className="detail-image">
          {product.images?.[0] ? <img src={product.images[0]} alt={product.name} /> : <div className="product-placeholder large">◎</div>}
        </div>
        <div className="detail-heading">
          <span className="category">{product.category}</span>
          <h1>{product.name}</h1>
          <div className="detail-price">{Number(product.price).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</div>
          <span className={`status status-${product.status}`}>{statusLabels[product.status] || product.status}</span>
        </div>
      </div>

      <div className="card detail-body">
        <h2>Descripción</h2>
        <p>{product.description || 'Este producto no tiene descripción.'}</p>

        {product.images?.length > 1 && (
          <>
            <h2 className="section-title">Imágenes</h2>
            <div className="image-grid">
              {product.images.map((image) => <img key={image} src={image} alt={product.name} />)}
            </div>
          </>
        )}

        <dl className="metadata">
          <div><dt>Vendedor</dt><dd>{product.seller}</dd></div>
          <div><dt>Categoría</dt><dd>{product.category}</dd></div>
          <div><dt>Estado</dt><dd>{statusLabels[product.status] || product.status}</dd></div>
          <div><dt>ID</dt><dd>{product._id}</dd></div>
          <div><dt>Creado</dt><dd>{new Date(product.createdAt).toLocaleString('es-ES')}</dd></div>
          <div><dt>Actualizado</dt><dd>{new Date(product.updatedAt).toLocaleString('es-ES')}</dd></div>
        </dl>

        <div className="form-actions">
          <Link className="button" to={ROUTES.productEdit(id)}>Editar</Link>
          <button className="button button-danger" onClick={remove}>Soft delete</button>
        </div>
      </div>
    </section>
  );
}
