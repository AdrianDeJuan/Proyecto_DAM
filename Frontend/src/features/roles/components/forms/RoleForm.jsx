import { useEffect, useState } from 'react';
const EMPTY = {
  name: '',
  description: '',
  permissions: '',
  isActive: true
};
export default function RoleForm({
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
      permissions: (initialValues?.permissions || []).join('\n'),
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
    if (!form.name.trim()) {
      setError('El nombre del rol es obligatorio.');
      return;
    }
    const permissions = form.permissions.split('\n').map((value) => value.trim()).filter(Boolean);
    setError('');
    await onSubmit({
      name: form.name.trim().toLowerCase(),
      description: form.description.trim(),
      permissions,
      isActive: form.isActive
    });
  }
  return <form
    className="card form-card"
    onSubmit={submit}>
    <div className="form-grid">
      <label>
        <span>Nombre del rol *</span>
        <input
          name="name"
          value={form.name}
          onChange={change}
          placeholder="buyer, seller, admin"
          maxLength="80"
          required />
      </label>
      <label className="checkbox-field">
        <span>Rol activo</span>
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
          rows="3"
          value={form.description}
          onChange={change}
          maxLength="500" />
      </label>
      <label className="full-width">
        <span>Permisos (uno por línea)</span>
        <textarea
          name="permissions"
          rows="5"
          value={form.permissions}
          onChange={change}
          placeholder={'product:create\nproduct:update\nproduct:delete'} />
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
        {submitting ? 'Guardando…' : 'Guardar rol'}
      </button>
    </div>
  </form>;
}
