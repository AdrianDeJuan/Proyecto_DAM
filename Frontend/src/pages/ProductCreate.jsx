import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProductForm from '../components/ProductForm';
import { useProducts } from '../hooks/useProducts';
import { ROUTES } from '../routes/paths';

export default function ProductCreate() {
  const navigate = useNavigate();
  const { createProduct } = useProducts();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function create(data) {
    setSubmitting(true);
    setError('');
    try {
      const created = await createProduct(data);
      navigate(ROUTES.productDetails(created._id));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <Link className="back-link" to={ROUTES.products}>← Volver a productos</Link>
      <div className="page-header compact">
        <div>
          <p className="eyebrow">NUEVO PRODUCTO</p>
          <h1>Vender producto</h1>
          <p className="muted">Añade un producto al catálogo de segunda mano.</p>
        </div>
      </div>
      {error && <div className="alert error">{error}</div>}
      <ProductForm onSubmit={create} submitLabel="Publicar producto" submitting={submitting} />
    </section>
  );
}
