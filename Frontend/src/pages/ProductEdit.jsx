import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ProductForm from '../components/ProductForm';
import Loading from '../components/Loading';
import { useProduct } from '../hooks/useProduct';
import { useProducts } from '../hooks/useProducts';
import { ROUTES } from '../routes/paths';

export default function ProductEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { product, loading, error: loadError } = useProduct(id);
  const { updateProduct } = useProducts();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function update(data) {
    setSubmitting(true);
    setError('');
    try {
      await updateProduct(id, data);
      navigate(ROUTES.productDetails(id));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Loading />;
  if (!product) {
    return <div className="alert error"><span>{loadError || 'Producto no encontrado.'}</span><Link to={ROUTES.products}>Volver</Link></div>;
  }

  return (
    <section>
      <Link className="back-link" to={ROUTES.productDetails(id)}>← Volver al detalle</Link>
      <div className="page-header compact">
        <div>
          <p className="eyebrow">EDITAR</p>
          <h1>Editar producto</h1>
          <p className="muted">Actualiza los datos del producto.</p>
        </div>
      </div>
      {error && <div className="alert error">{error}</div>}
      <ProductForm initialValues={product} onSubmit={update} submitLabel="Guardar cambios" submitting={submitting} />
    </section>
  );
}
