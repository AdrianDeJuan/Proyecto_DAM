import { useProductForm } from '../hooks/useProductForm';

export default function ProductForm({ initialValues, onSubmit, submitLabel = 'Guardar', submitting = false }) {
  const { form, errors, change, validate, getPayload } = useProductForm(initialValues);

  async function submit(event) {
    event.preventDefault();
    if (!validate()) return;
    await onSubmit(getPayload());
  }

  return (
    <form className="card form-card" onSubmit={submit} noValidate>
      <div className="form-grid">
        <label>
          <span>Nombre *</span>
          <input name="name" value={form.name} onChange={change} maxLength={120} placeholder="MacBook Air M1" />
          {errors.name && <small className="field-error">{errors.name}</small>}
        </label>

        <label>
          <span>Categoría *</span>
          <input name="category" value={form.category} onChange={change} maxLength={80} placeholder="Electrónica" />
          {errors.category && <small className="field-error">{errors.category}</small>}
        </label>

        <label>
          <span>Precio (€) *</span>
          <input name="price" type="number" min="0" step="0.01" value={form.price} onChange={change} placeholder="650" />
          {errors.price && <small className="field-error">{errors.price}</small>}
        </label>

        <label>
          <span>Estado</span>
          <select name="status" value={form.status} onChange={change}>
            <option value="available">Disponible</option>
            <option value="reserved">Reservado</option>
            <option value="sold">Vendido</option>
          </select>
        </label>

        <label>
          <span>Vendedor *</span>
          <input name="seller" value={form.seller} onChange={change} maxLength={120} placeholder="Ana García" />
          {errors.seller && <small className="field-error">{errors.seller}</small>}
        </label>

        <label className="full-width">
          <span>Descripción *</span>
          <textarea name="description" value={form.description} onChange={change} maxLength={2000} rows="6" placeholder="Describe el producto, su estado y qué incluye..." />
          <small className="counter">{form.description.length}/2000</small>
          {errors.description && <small className="field-error">{errors.description}</small>}
        </label>

        <label className="full-width">
          <span>Imágenes</span>
          <textarea name="images" value={form.images} onChange={change} rows="4" placeholder="Una URL por línea" />
          <small className="hint">Máximo 10 URLs. La primera se usará como imagen principal.</small>
          {errors.images && <small className="field-error">{errors.images}</small>}
        </label>
      </div>

      <div className="form-actions">
        <button className="button" disabled={submitting}>
          {submitting ? 'Guardando…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
