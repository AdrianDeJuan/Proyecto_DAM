import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import SellerForm from '../../features/sellers/components/forms/SellerForm';
import { useSellers } from '../../hooks/useSellers';
import { ROUTES } from '../../routes/paths';

export default function SellerNewPage() {
  const navigate = useNavigate();
  const {
    create,
    error,
    options,
    optionsLoading,
    loadFormOptions
  } = useSellers();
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
      navigate(ROUTES.adminSellers);
    } catch (err) {
      setFormError(err.message || 'No se pudo crear el registro.');
    } finally {
      setSubmitting(false);
    }
  }
  return <section>
    <Link
      className="back-link"
      to={ROUTES.adminSellers}>← Volver al dashboard</Link>

    <div className="page-header compact"><div>
      <p className="eyebrow">NUEVO VENDEDOR</p>
      <h1>Crear vendedor</h1>
      <p className="muted">Activa el perfil comercial de una cuenta compradora sin crear otro usuario.</p>
    </div></div>

    <ErrorMessage message={formError || error} />

    {optionsLoading ? <Skeleton
      variant="form"
      count={5} /> : <SellerForm
      options={options}
      onSubmit={handleSubmit}
      onCancel={() => navigate(ROUTES.adminSellers)}
      submitting={submitting} />}
  </section>;
}
