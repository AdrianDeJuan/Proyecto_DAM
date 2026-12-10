import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import SellerForm from '../../features/sellers/components/forms/SellerForm';
import { useSellers } from '../../hooks/useSellers';
import { ROUTES } from '../../routes/paths';

export default function SellerEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    loadSeller,
    update,
    loading,
    error,
    options,
    optionsLoading,
    loadFormOptions
  } = useSellers();
  const [record, setRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  useEffect(() => {
    Promise.all([loadSeller(id),
    loadFormOptions(id)]).then(([record]) => setRecord(record)).catch(() => { });
  }, [id,
    loadSeller,
    loadFormOptions]);
  async function handleSubmit(payload) {
    setSubmitting(true);
    setFormError('');
    try {
      await update(id, payload);
      navigate(ROUTES.adminSellers);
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
        <Link to={ROUTES.adminSellers}>Volver</Link>
      </ErrorMessage>
    );
  return <section>
    <Link
      className="back-link"
      to={ROUTES.adminSellers}>← Volver al dashboard</Link>

    <div className="page-header compact"><div>
      <p className="eyebrow">EDITAR VENDEDOR</p>
      <h1>{record.displayName || 'Editar vendedor'}</h1>
    </div></div>

    <ErrorMessage message={formError || error} />

    <SellerForm
      initialValues={record}
      options={options}
      onSubmit={handleSubmit}
      onCancel={() => navigate(ROUTES.adminSellers)}
      submitting={submitting} />
  </section>;
}
