import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import VariantForm from '../../features/variants/components/forms/VariantForm';
import { useVariants } from '../../hooks/useVariants';
import { ROUTES } from '../../routes/paths';

export default function VariantNewPage() {
  const { productId = '' } = useParams();
  const navigate = useNavigate();
  const {
    create,
    error,
    options,
    optionsLoading,
    loadFormOptions
  } = useVariants();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadFormOptions().catch(() => { });
  }, [loadFormOptions]);

  async function handleSubmit(payload) {
    setSubmitting(true);
    setFormError('');
    try {
      const variant = await create(payload);
      const relatedProductId = productId || variant.product?._id || variant.product;
      navigate(relatedProductId ? ROUTES.productDetail(relatedProductId) : ROUTES.adminVariants);
    } catch (err) {
      setFormError(err.message || 'No se pudo crear la variante.');
    } finally {
      setSubmitting(false);
    }
  }

  const backPath = productId ? ROUTES.productDetail(productId) : ROUTES.adminVariants;
  return (
    <section>
      <Link className="back-link" to={backPath}>← Volver</Link>
      <div className="page-header compact">
        <div>
          <p className="eyebrow">NUEVA VARIANTE</p>
          <h1>Crear variante</h1>
          <p className="muted">Los campos específicos se cargan desde la categoría del producto seleccionado.</p>
        </div>
      </div>
      <ErrorMessage message={formError || error} />
      {optionsLoading ? <Skeleton variant="form" count={5} /> : (
        <VariantForm
          options={options}
          initialProductId={productId}
          onSubmit={handleSubmit}
          onCancel={() => navigate(backPath)}
          submitting={submitting} />
      )}
    </section>
  );
}
