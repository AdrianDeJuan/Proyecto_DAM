import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import VariantForm from '../../features/variants/components/forms/VariantForm';
import { useVariants } from '../../hooks/useVariants';
import { ROUTES } from '../../routes/paths';

export default function VariantEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    loadVariant,
    update,
    loading,
    error,
    options,
    optionsLoading,
    loadFormOptions
  } = useVariants();
  const [record, setRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  useEffect(() => {
    Promise.all([loadVariant(id),
    loadFormOptions()]).then(([record]) => setRecord(record)).catch(() => { });
  }, [id,
    loadVariant,
    loadFormOptions]);
  async function handleSubmit(payload) {
    setSubmitting(true);
    setFormError('');
    try {
      await update(id, payload);
      navigate(ROUTES.adminVariants);
    } catch (err) {
      setFormError(err.message || 'No se pudo actualizar el registro.');
    } finally {
      setSubmitting(false);
    }
  }
  if (loading || optionsLoading) return <Skeleton
    variant="form"
    count={5} />;
  if (
    !record
  )
    return (
      <ErrorMessage message={formError || error || 'Registro no encontrado.'}>
        <Link to={ROUTES.adminVariants}>Volver</Link>
      </ErrorMessage>
    );
  return <section>
    <Link
      className="back-link"
      to={ROUTES.adminVariants}>← Volver al dashboard</Link>

    <div className="page-header compact"><div>
      <p className="eyebrow">EDITAR VARIANTE</p>
      <h1>{record.sku || 'Editar variante'}</h1>
    </div></div>

    <ErrorMessage message={formError || error} />

    <VariantForm
      initialValues={record}
      options={options}
      onSubmit={handleSubmit}
      onCancel={() => navigate(ROUTES.adminVariants)}
      submitting={submitting} />
  </section>;
}
