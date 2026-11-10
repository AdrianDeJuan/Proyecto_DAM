import { useEffect, useState } from 'react';
const EMPTY = {
  city: '',
  street: '',
  postalCode: '',
  images: '',
  isActive: true
};
export default function LocationForm({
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
      city: initialValues?.city || '',
      street: initialValues?.street || '',
      postalCode: initialValues?.postalCode || '',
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
    if (!form.city.trim()) {
      setError('La ciudad es obligatoria.');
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
      city: form.city.trim(),
      street: form.street.trim(),
      postalCode: form.postalCode.trim(),
      imageUrls,
      isActive: form.isActive
    });
  }
  return <form
    className="card form-card"
    onSubmit={submit}>
    <div className="form-grid">
      <label>
        <span>Ciudad *</span>
        <input
          name="city"
          value={form.city}
          onChange={change}
          maxLength="120"
          required />
      </label>
      <label>
        <span>Calle / punto de encuentro</span>
        <input
          name="street"
          value={form.street}
          onChange={change}
          maxLength="200" />
      </label>
      <label>
        <span>Código postal</span>
        <input
          name="postalCode"
          value={form.postalCode}
          onChange={change}
          maxLength="20" />
      </label>
      <label className="checkbox-field">
        <span>Ubicación activa</span>
        <input
          type="checkbox"
          name="isActive"
          checked={form.isActive}
          onChange={change} />
      </label>
      <label className="full-width">
        <span>URLs de imágenes de la ubicación (una por línea)</span>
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
    {error && <div className="alert error">{error}</div>}
    <div className="form-actions">
      <button
        type="button"
        className="button button-ghost"
        onClick={onCancel}>Cancelar</button>
      <button
        className="button"
        disabled={submitting}>
        {submitting ? 'Guardando…' : 'Guardar ubicación'}
      </button>
    </div>
  </form>;
}
