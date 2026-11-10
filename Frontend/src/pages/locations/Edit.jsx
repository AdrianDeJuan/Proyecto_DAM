import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import LocationForm from '../../features/locations/components/forms/LocationForm';
import { useLocations } from '../../hooks/useLocations';
import { ROUTES } from '../../routes/paths';

export default function Edit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    loadLocation,
    update,
    loading,
    error
  } = useLocations();
  const [record, setRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  useEffect(() => {
    loadLocation(id).then(setRecord).catch(() => { });
  }, [id,
    loadLocation]);
  async function handleSubmit(payload) {
    setSubmitting(true);
    setFormError('');
    try {
      await update(id, payload);
      navigate(ROUTES.adminLocations);
    } catch (err) {
      setFormError(err.message || 'No se pudo actualizar el registro.');
    } finally {
      setSubmitting(false);
    }
  }
  if (loading) return <Skeleton
    variant="form"
    count={5} />;
  if (
    !record
  )
    return <div className="alert error">
    {formError || error || 'Registro no encontrado.'}
    <Link to={ROUTES.adminLocations}>Volver</Link>
  </div>;
  return <section>
    <Link
      className="back-link"
      to={ROUTES.adminLocations}>← Volver al dashboard</Link>

    <div className="page-header compact"><div>
      <p className="eyebrow">EDITAR UBICACIÓN</p>
      <h1>{record.city || 'Editar ubicación'}</h1>
    </div></div>

    {(formError || error) && <div className="alert error">{formError || error}</div>}

    <LocationForm
      initialValues={record}
      onSubmit={handleSubmit}
      onCancel={() => navigate(ROUTES.adminLocations)}
      submitting={submitting} />
  </section>;
}
