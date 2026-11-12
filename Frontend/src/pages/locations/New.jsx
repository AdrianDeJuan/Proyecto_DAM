import { useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate } from 'react-router-dom';
import LocationForm from '../../features/locations/components/forms/LocationForm';
import { useLocations } from '../../hooks/useLocations';
import { ROUTES } from '../../routes/paths';

export default function New() {
  const navigate = useNavigate();
  const { create, error } = useLocations();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  async function handleSubmit(payload) {
    setSubmitting(true);
    setFormError('');
    try {
      await create(payload);
      navigate(ROUTES.adminLocations);
    } catch (err) {
      setFormError(err.message || 'No se pudo crear el registro.');
    } finally {
      setSubmitting(false);
    }
  }
  return <section>
    <Link
      className="back-link"
      to={ROUTES.adminLocations}>← Volver al dashboard</Link>

    <div className="page-header compact"><div>
      <p className="eyebrow">NUEVA UBICACIÓN</p>
      <h1>Crear ubicación</h1>
      <p className="muted">Gestiona ciudades, calles y puntos de encuentro.</p>
    </div></div>

    <ErrorMessage message={formError || error} />

    <LocationForm
      onSubmit={handleSubmit}
      onCancel={() => navigate(ROUTES.adminLocations)}
      submitting={submitting} />
  </section>;
}
