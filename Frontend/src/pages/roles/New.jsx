import { useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate } from 'react-router-dom';
import RoleForm from '../../features/roles/components/forms/RoleForm';
import { useRoles } from '../../hooks/useRoles';
import { ROUTES } from '../../routes/paths';

export default function RoleNewPage() {
  const navigate = useNavigate();
  const { create, error } = useRoles();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  async function handleSubmit(payload) {
    setSubmitting(true);
    setFormError('');
    try {
      await create(payload);
      navigate(ROUTES.adminRoles);
    } catch (err) {
      setFormError(err.message || 'No se pudo crear el registro.');
    } finally {
      setSubmitting(false);
    }
  }
  return <section>
    <Link
      className="back-link"
      to={ROUTES.adminRoles}>← Volver al dashboard</Link>

    <div className="page-header compact"><div>
      <p className="eyebrow">NUEVO ROL</p>
      <h1>Crear rol</h1>
      <p className="muted">Gestiona los roles y permisos disponibles.</p>
    </div></div>

    <ErrorMessage message={formError || error} />

    <RoleForm
      onSubmit={handleSubmit}
      onCancel={() => navigate(ROUTES.adminRoles)}
      submitting={submitting} />
  </section>;
}
