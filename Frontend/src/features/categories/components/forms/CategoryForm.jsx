import { useEffect, useState } from 'react';
const EMPTY = {
  name: '',
  description: '',
  images: '',
  isActive: true
};
export default function CategoryForm({
  initialValues,
  onSubmit,
  onCancel,
  submitting = false
}) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  useEffect(() => {
    setForm({
      ...EMPTY,
      name: initialValues?.name || '',
      description: initialValues?.description || '',
      images: (initialValues?.images || []).map((image) => image.url || image).filter(Boolean).join('\n'),
      isActive: initialValues?.isActive !== false
    });
    setError('');
  }, [initialValues]);
  function change(event) {
    const {
      name,
      value,
      checked,
      type
    } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value
    }));
  }
  async function submit(event) {
    event.preventDefault();
    if (form.name.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    const imageUrls = form.images.split('\n').map((url) => url.trim()).filter(Boolean);
    if (imageUrls.length > 10) {
      setError('Puedes asociar como máximo 10 imágenes.');
      return;
    }
    const invalidImageUrl = imageUrls.some((url) => {
      try {
        return !['http:', 'https:'].includes(new URL(url).protocol);
      } catch {
        return true;
      }
    });
    if (invalidImageUrl) {
      setError('Todas las imágenes deben ser URL válidas que empiecen por http o https.');
      return;
    }
    setError('');
    await onSubmit({
      name: form.name.trim(),
      description: form.description.trim(),
      imageUrls,
      isActive: form.isActive
    });
  }
  return <form
    className="card form-card"
    onSubmit={submit}>
    <div className="form-grid">
      <label>
        <span>Nombre *</span>
        <input
          name="name"
          value={form.name}
          onChange={change}
          maxLength="100"
          required />
      </label>
      <label className="checkbox-field">
        <span>Categoría activa</span>
        <input
          type="checkbox"
          name="isActive"
          checked={form.isActive}
          onChange={change} />
      </label>
      <label className="full-width">
        <span>Descripción</span>
        <textarea
          name="description"
          rows="4"
          maxLength="1000"
          value={form.description}
          onChange={change} />
      </label>
      <label className="full-width">
        <span>URLs de imágenes de la categoría (una por línea)</span>
        <textarea
          name="images"
          rows="4"
          value={form.images}
          onChange={change}
          placeholder="https://..." />
        <small className="hint">
          La primera URL será la imagen principal. Máximo 10.
        </small>
      </label>
    </div>
    {initialValues?.slug && <p className="hint">Slug generado: <strong>{initialValues.slug}</strong></p>}
    {error && <div className="alert error">{error}</div>}
    <div className="form-actions">
      <button
        type="button"
        className="button button-ghost"
        onClick={onCancel}>Cancelar</button>
      <button
        className="button"
        disabled={submitting}>
        {submitting ? 'Guardando…' : 'Guardar categoría'}
      </button>
    </div>
  </form>;
}
