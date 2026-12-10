import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import ProductForm from '../../features/products/components/forms/ProductForm';
import { useProducts } from '../../hooks/useProducts';
import { ROUTES } from '../../routes/paths';

export default function ProductNewPage() {
  const navigate = useNavigate();
  const {
    categories,
    sellers,
    locations,
    optionsLoading,
    error,
    loadFormOptions,
    createProduct
  } = useProducts();
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const missingOptions = [
    categories.length === 0 ? 'categorías' : null,
    sellers.length === 0 ? 'vendedores' : null,
    locations.length === 0 ? 'ubicaciones' : null
  ].filter(Boolean);

  useEffect(() => {
    loadFormOptions().catch(() => { });
  }, [loadFormOptions]);

  async function handleCreate(data) {
    setSubmitting(true);
    setFormError('');
    try {
      const product = await createProduct(data);
      navigate(ROUTES.productDetail(product._id));
    } catch (err) {
      setFormError(err.message || 'No se pudo crear el producto.');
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
          <h1>Crear producto</h1>
          <p className="muted">Primero guarda la información general. Después podrás añadir todas las variantes que necesites.</p>
        </div>
        <button
          className="button button-secondary"
          type="button"
          onClick={() => loadFormOptions().catch(() => { })}
          disabled={optionsLoading}>
          {optionsLoading ? 'Actualizando…' : 'Actualizar listas'}
        </button>
      </div>

      <ErrorMessage message={formError || error} />
      {optionsLoading ? <Skeleton variant="form" count={7} /> : error ? null : missingOptions.length > 0 ? (
        <ErrorMessage message={`Faltan registros activos en estas listas: ${missingOptions.join(', ')}. Comprueba que existan y estén activos.`} />
      ) : (
        <ProductForm
          categories={categories}
          sellers={sellers}
          locations={locations}
          onSubmit={handleCreate}
          submitLabel="Crear producto"
          submitting={submitting} />
      )}
    </section>
  );
}
