import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import VariantForm from '../../features/variants/components/forms/VariantForm';
import { useVariants } from '../../hooks/useVariants';
import { ROUTES } from '../../routes/paths';

export default function New() {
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
      await create(payload);
      navigate(ROUTES.adminVariants);
    } catch (err) {
      setFormError(err.message || 'No se pudo crear el registro.');
    } finally {
      setSubmitting(false);
    }
  }
  return <section>
    <Link
      className="back-link"
      to={ROUTES.adminVariants}>← Volver al dashboard</Link>

    <div className="page-header compact"><div>
      <p className="eyebrow">NUEVA VARIANTE</p>
      <h1>Crear variante</h1>
      <p className="muted">Gestiona SKU, precio, stock y estado de cada variante.</p>
    </div></div>

    <ErrorMessage message={formError || error} />

    {optionsLoading ? <Skeleton
      variant="form"
      count={5} /> : <VariantForm
      options={options}
      onSubmit={handleSubmit}
      onCancel={() => navigate(ROUTES.adminVariants)}
      submitting={submitting} />}
  </section>;
}
