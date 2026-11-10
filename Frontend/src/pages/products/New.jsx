import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import ProductForm from '../../features/products/components/forms/ProductForm';
import { useProducts } from '../../hooks/useProducts';
import { ROUTES } from '../../routes/paths';

export default function New() {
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

  useEffect(() => {
    loadFormOptions().catch(() => { });
  }, [loadFormOptions]);

  async function handleCreate(data) {
    setSubmitting(true);
    setFormError('');
    try {
      await createProduct(data);
      navigate(ROUTES.products);
    } catch (err) {
      setFormError(err.message || 'No se pudo crear el producto.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <Link
        className="back-link"
        to={ROUTES.products}>← Volver a productos</Link>

      <div className="page-header compact">
        <div>
          <p className="eyebrow">NUEVO PRODUCTO</p>

          <h1>Crear producto</h1>

          <p className="muted">
            Se crearán el producto, su primera variante y las imágenes asociadas.
            Categorías, vendedores y ubicaciones se cargan desde la base de datos.
          </p>
        </div>

        <button
          className="button button-secondary"
          type="button"
          onClick={() => loadFormOptions().catch(() => { })}
          disabled={optionsLoading}>
          {optionsLoading ? 'Actualizando…' : 'Actualizar listas'}
        </button>
      </div>

      {(formError || error) && <div
        className="alert error"
        role="alert">{formError || error}</div>}

      {optionsLoading ?
        (
          <Skeleton
            variant="form"
            count={7} />
        ) :
        categories.length === 0 || sellers.length === 0 || locations.length === 0 ? (
          <div
            className="alert error"
            role="alert">
            Para crear un producto necesitas al menos una categoría, un vendedor y una ubicación activos.
          </div>
        ) : (
          <ProductForm

            categories={categories}
            sellers={sellers}
            locations={locations}
            onSubmit={handleCreate}
            submitLabel="Crear producto"
            submitting={submitting}
          />
        )}
    </section>
  );
}
