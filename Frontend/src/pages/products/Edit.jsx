import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import ProductForm from '../../features/products/components/forms/ProductForm';
import { useProducts } from '../../hooks/useProducts';
import { ROUTES } from '../../routes/paths';

export default function ProductEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    categories,
    sellers,
    locations,
    loading,
    optionsLoading,
    error,
    loadProduct,
    loadFormOptions,
    updateProduct
  } = useProducts();
  const [product, setProduct] = useState(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([loadProduct(id), loadFormOptions()])
      .then(([loadedProduct]) => setProduct(loadedProduct))
      .catch(() => { });
  }, [id, loadProduct, loadFormOptions]);

  async function handleUpdate(data) {
    setSubmitting(true);
    setFormError('');
    try {
      const updated = await updateProduct(id, data);
      setProduct(updated);
      navigate(ROUTES.productDetail(id));
    } catch (err) {
      setFormError(err.message || 'No se pudo actualizar el producto.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || optionsLoading) return <Skeleton variant="form" count={7} />;
  if (!product) {
    return <ErrorMessage message={formError || error || 'Producto no encontrado.'}>
      <Link to={ROUTES.products}>Volver a productos</Link>
    </ErrorMessage>;
  }

  return (
    <section>
      <Link className="back-link" to={ROUTES.productDetail(id)}>← Volver al producto</Link>
      <div className="page-header compact">
        <div>
          <p className="eyebrow">EDITAR PRODUCTO</p>
          <h1>{product.name}</h1>
          <p className="muted">Actualiza la información general y los atributos compartidos por sus variantes.</p>
        </div>
      </div>
      <ErrorMessage message={formError || error} />
      <ProductForm
        initialValues={product}
        categories={categories}
        sellers={sellers}
        locations={locations}
        onSubmit={handleUpdate}
        submitLabel="Guardar cambios"
        submitting={submitting} />
    </section>
  );
}
