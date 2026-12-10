import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import UserForm from '../../features/users/components/forms/UserForm';
import { useUsers } from '../../hooks/useUsers';
import { ROUTES } from '../../routes/paths';

export default function UserEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    loadUser,
    update,
    loading,
    error,
    options,
    optionsLoading,
    loadFormOptions
  } = useUsers();
  const [record, setRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  useEffect(() => {
    Promise.all([loadUser(id),
    loadFormOptions()]).then(([record]) => setRecord(record)).catch(() => { });
  }, [id,
    loadUser,
    loadFormOptions]);
  async function handleSubmit(payload) {
    setSubmitting(true);
    setFormError('');
    try {
      await update(id, payload);
      navigate(ROUTES.adminUsers);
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
        <Link to={ROUTES.adminUsers}>Volver</Link>
      </ErrorMessage>
    );
  return <section>
    <Link
      className="back-link"
      to={ROUTES.adminUsers}>← Volver al dashboard</Link>

    <div className="page-header compact"><div>
      <p className="eyebrow">EDITAR USUARIO</p>
      <h1>{record.name || 'Editar usuario'}</h1>
    </div></div>

    <ErrorMessage message={formError || error} />

    <UserForm
      initialValues={record}
      options={options}
      onSubmit={handleSubmit}
      onCancel={() => navigate(ROUTES.adminUsers)}
      submitting={submitting} />
  </section>;
}
