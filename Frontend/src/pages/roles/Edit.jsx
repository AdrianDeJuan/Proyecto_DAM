import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import RoleForm from '../../features/roles/components/forms/RoleForm';
import { useRoles } from '../../hooks/useRoles';
import { ROUTES } from '../../routes/paths';

export default function RoleEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    loadRole,
    update,
    loading,
    error
  } = useRoles();
  const [record, setRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  useEffect(() => {
    loadRole(id).then(setRecord).catch(() => { });
  }, [id,
    loadRole]);
  async function handleSubmit(payload) {
    setSubmitting(true);
    setFormError('');
    try {
      await update(id, payload);
      navigate(ROUTES.adminRoles);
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
    return (
      <ErrorMessage message={formError || error || 'Registro no encontrado.'}>
        <Link to={ROUTES.adminRoles}>Volver</Link>
      </ErrorMessage>
    );
  return <section>
    <Link
      className="back-link"
      to={ROUTES.adminRoles}>← Volver al dashboard</Link>

    <div className="page-header compact"><div>
      <p className="eyebrow">EDITAR ROL</p>
      <h1>{record.name || 'Editar rol'}</h1>
    </div></div>

    <ErrorMessage message={formError || error} />

    <RoleForm
      initialValues={record}
      onSubmit={handleSubmit}
      onCancel={() => navigate(ROUTES.adminRoles)}
      submitting={submitting} />
  </section>;
}
