import { useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate } from 'react-router-dom';
import CategoryForm from '../../features/categories/components/forms/CategoryForm';
import { useCategories } from '../../hooks/useCategories';
import { ROUTES } from '../../routes/paths';

export default function CategoryNewPage() {
  const navigate = useNavigate();
  const { create, error } = useCategories();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  async function handleSubmit(payload) {
    setSubmitting(true);
    setFormError('');
    try {
      await create(payload);
      navigate(ROUTES.adminCategories);
    } catch (err) {
      setFormError(err.message || 'No se pudo crear el registro.');
    } finally {
      setSubmitting(false);
    }
  }
  return <section>
    <Link
      className="back-link"
      to={ROUTES.adminCategories}>← Volver al dashboard</Link>

    <div className="page-header compact"><div>
      <p className="eyebrow">NUEVO CATEGORÍA</p>
      <h1>Crear categoría</h1>
      <p className="muted">Gestiona las categorías del catálogo.</p>
    </div></div>

    <ErrorMessage message={formError || error} />

    <CategoryForm
      onSubmit={handleSubmit}
      onCancel={() => navigate(ROUTES.adminCategories)}
      submitting={submitting} />
  </section>;
}
