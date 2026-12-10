import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import CategoryForm from '../../features/categories/components/forms/CategoryForm';
import { useCategories } from '../../hooks/useCategories';
import { ROUTES } from '../../routes/paths';

export default function CategoryEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    loadCategory,
    update,
    loading,
    error
  } = useCategories();
  const [record, setRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  useEffect(() => {
    loadCategory(id).then(setRecord).catch(() => { });
  }, [id,
    loadCategory]);
  async function handleSubmit(payload) {
    setSubmitting(true);
    setFormError('');
    try {
      await update(id, payload);
      navigate(ROUTES.adminCategories);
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
        <Link to={ROUTES.adminCategories}>Volver</Link>
      </ErrorMessage>
    );
  return <section>
    <Link
      className="back-link"
      to={ROUTES.adminCategories}>← Volver al dashboard</Link>

    <div className="page-header compact"><div>
      <p className="eyebrow">EDITAR CATEGORÍA</p>
      <h1>{record.name || 'Editar categoría'}</h1>
    </div></div>

    <ErrorMessage message={formError || error} />

    <CategoryForm
      initialValues={record}
      onSubmit={handleSubmit}
      onCancel={() => navigate(ROUTES.adminCategories)}
      submitting={submitting} />
  </section>;
}
