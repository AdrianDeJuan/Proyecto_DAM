import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import UserForm from '../../features/users/components/forms/UserForm';
import { useUsers } from '../../hooks/useUsers';
import { ROUTES } from '../../routes/paths';

export default function UserNewPage() {
  const navigate = useNavigate();
  const {
    create,
    error,
    options,
    optionsLoading,
    loadFormOptions
  } = useUsers();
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
      navigate(ROUTES.adminUsers);
    } catch (err) {
      setFormError(err.message || 'No se pudo crear el registro.');
    } finally {
      setSubmitting(false);
    }
  }
  return <section>
    <Link
      className="back-link"
      to={ROUTES.adminUsers}>← Volver al dashboard</Link>

    <div className="page-header compact"><div>
      <p className="eyebrow">NUEVO USUARIO</p>
      <h1>Crear usuario</h1>
      <p className="muted">Gestiona usuarios, roles y ubicaciones habituales.</p>
    </div></div>

    <ErrorMessage message={formError || error} />

    {optionsLoading ? <Skeleton
      variant="form"
      count={5} /> : <UserForm
      options={options}
      onSubmit={handleSubmit}
      onCancel={() => navigate(ROUTES.adminUsers)}
      submitting={submitting} />}
  </section>;
}
