import { useEffect, useState } from 'react';
const EMPTY = {
  name: '',
  email: '',
  password: '',
  phone: '',
  role: '',
  location: '',
  status: 'active',
  isActive: true
};
const idOf = (value) => value && typeof value === 'object' ? value._id : value;
export default function UserForm({
  initialValues,
  options = {},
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
      email: initialValues?.email || '',
      password: '',
      phone: initialValues?.phone || '',
      role: idOf(initialValues?.role) || '',
      location: idOf(initialValues?.location) || '',
      status: initialValues?.status || 'active',
      isActive: initialValues?.isActive !== false
    });
    setError('');
  }, [initialValues]);
  const roles = [...(options.roles || [])];
  const locations = [...(options.locations || [])];
  if (initialValues?.role?._id && !roles.some((item) => item._id === initialValues.role._id)) roles.unshift(initialValues.role);
  if (
    initialValues?.location?._id &&
    !locations.some((item) => item._id === initialValues.location._id)
  )
    locations.unshift(initialValues.location);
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
    if (!form.name.trim() || !form.email.trim() || !form.role || (!initialValues && !form.password)) {
      setError('Nombre, email, rol y contraseña son obligatorios al crear un usuario.');
      return;
    }
    setError('');
    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim() || null,
      role: form.role,
      location: form.location || null,
      status: form.status,
      isActive: form.isActive
    };
    if (form.password) payload.password = form.password;
    if (initialValues && String(idOf(initialValues.role)) === String(form.role)) delete payload.role;
    if (initialValues && String(idOf(initialValues.location) || '') === String(form.location || '')) delete payload.location;
    await onSubmit(payload);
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
          maxLength="120"
          required />
      </label>
      <label>
        <span>Email *</span>
        <input
          type="email"
          name="email"
          value={form.email}
          onChange={change}
          maxLength="200"
          required />
      </label>
      <label>
        <span>{initialValues ? 'Nueva contraseña (opcional)' : 'Contraseña *'}</span>
        <input
          type="password"
          name="password"
          value={form.password}
          onChange={change}
          minLength="12"
          maxLength="128"
          autoComplete="new-password"
          required={!initialValues} />
      </label>
      <label>
        <span>Teléfono</span>
        <input
          name="phone"
          value={form.phone}
          onChange={change}
          maxLength="40" />
      </label>
      <label>
        <span>Rol *</span>
        <select
          name="role"
          value={form.role}
          onChange={change}
          required>
          <option value="">Selecciona un rol</option>
          {roles.map((item) => <option
            key={item._id}
            value={item._id}>{item.name}</option>)}
        </select>
      </label>
      <label>
        <span>Ubicación habitual</span>
        <select
          name="location"
          value={form.location}
          onChange={change}>
          <option value="">Sin ubicación</option>
          {locations.map((item) => <option
            key={item._id}
            value={item._id}>
            {[item.city,
            item.street].filter(Boolean).join(' · ')}
          </option>)}
        </select>
      </label>
      <label>
        <span>Estado</span>
        <select
          name="status"
          value={form.status}
          onChange={change}>
          <option value="active">Activo</option>
          <option value="inactive">Inactivo</option>
          <option value="suspended">Suspendido</option>
        </select>
      </label>
      <label className="checkbox-field">
        <span>Usuario activo</span>
        <input
          type="checkbox"
          name="isActive"
          checked={form.isActive}
          onChange={change} />
      </label>
    </div>
    {error && <div className="alert error">{error}</div>}
    {roles.length === 0 && <div className="alert error">No hay roles activos. Crea primero un rol para poder crear usuarios.</div>}
    <div className="form-actions">
      <button
        type="button"
        className="button button-ghost"
        onClick={onCancel}>Cancelar</button>
      <button
        className="button"
        disabled={submitting || roles.length === 0}>
        {submitting ? 'Guardando…' : 'Guardar usuario'}
      </button>
    </div>
  </form>;
}
