import { useEffect, useState } from 'react';

const EMPTY = {
  name: '',
  email: '',
  password: '',
  phone: '',
  roles: [],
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
  const roles = [...(options.roles || [])];
  const locations = [...(options.locations || [])];

  useEffect(() => {
    const initialRoles = Array.isArray(initialValues?.roles)
      ? initialValues.roles.map(idOf).map((id) => String(id))
      : (initialValues?.role ? [String(idOf(initialValues.role))] : []);

    setForm({
      ...EMPTY,
      name: initialValues?.name || '',
      email: initialValues?.email || '',
      phone: initialValues?.phone || '',
      roles: initialRoles,
      location: idOf(initialValues?.location) || '',
      status: initialValues?.status || 'active',
      isActive: initialValues?.isActive !== false
    });
    setError('');
  }, [initialValues]);

  for (const role of initialValues?.roles || []) {
    if (role?._id && !roles.some((item) => String(item._id) === String(role._id))) {
      roles.unshift(role);
    }
  }
  if (initialValues?.role?._id && !roles.some((item) => String(item._id) === String(initialValues.role._id))) {
    roles.unshift(initialValues.role);
  }
  if (initialValues?.location?._id && !locations.some((item) => String(item._id) === String(initialValues.location._id))) {
    locations.unshift(initialValues.location);
  }

  function change(event) {
    const { name, value, checked, type } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value
    }));
    setError('');
  }

  function toggleRole(roleId, checked) {
    setForm((current) => ({
      ...current,
      roles: checked
        ? [...new Set([...current.roles, roleId])]
        : current.roles.filter((id) => id !== roleId)
    }));
    setError('');
  }

  async function submit(event) {
    event.preventDefault();

    if (!form.name.trim() || !form.email.trim() || !form.roles.length || (!initialValues && !form.password)) {
      setError('Nombre, email, al menos un rol y contraseña son obligatorios al crear un usuario.');
      return;
    }

    const selectedRoleNames = roles
      .filter((role) => form.roles.includes(String(role._id)))
      .map((role) => role.name);

    if (selectedRoleNames.includes('admin') && selectedRoleNames.length > 1) {
      setError('El rol administrador debe asignarse de forma exclusiva.');
      return;
    }

    if (!selectedRoleNames.includes('admin') && !selectedRoleNames.includes('buyer')) {
      setError('Toda cuenta no administrativa debe conservar el rol comprador.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim() || null,
      roles: form.roles,
      location: form.location || null,
      status: form.status,
      isActive: form.isActive
    };
    if (form.password) payload.password = form.password;

    const initialRoleIds = (initialValues?.roles || (initialValues?.role ? [initialValues.role] : [])).map(idOf).map(String).sort();
    const nextRoleIds = [...form.roles].map(String).sort();
    if (initialValues && JSON.stringify(initialRoleIds) === JSON.stringify(nextRoleIds)) delete payload.roles;
    if (initialValues && String(idOf(initialValues.location) || '') === String(form.location || '')) delete payload.location;

    await onSubmit(payload);
  }

  return (
    <form className="card form-card" onSubmit={submit}>
      <div className="form-grid">
        <label>
          <span>Nombre *</span>
          <input name="name" value={form.name} onChange={change} maxLength="120" required />
        </label>
        <label>
          <span>Email *</span>
          <input type="email" name="email" value={form.email} onChange={change} maxLength="200" required />
        </label>
        <label>
          <span>{initialValues ? 'Nueva contraseña (opcional)' : 'Contraseña *'}</span>
          <input type="password" name="password" value={form.password} onChange={change} minLength="12" maxLength="128" autoComplete="new-password" required={!initialValues} />
        </label>
        <label>
          <span>Teléfono</span>
          <input name="phone" value={form.phone} onChange={change} maxLength="40" />
        </label>
        <fieldset className="user-roles-fieldset">
          <legend>Roles *</legend>
          <div className="user-roles-options">
            {roles.map((item) => (
              <label className="checkbox-field" key={item._id}>
                <input
                  type="checkbox"
                  checked={form.roles.includes(String(item._id))}
                  onChange={(event) => toggleRole(String(item._id), event.target.checked)}
                />
                <span>{item.name === 'buyer' ? 'Comprador' : item.name === 'seller' ? 'Vendedor' : item.name === 'admin' ? 'Administrador' : item.name}</span>
              </label>
            ))}
          </div>
          <small className="hint">Una cuenta puede ser compradora y vendedora. El rol administrador se asigna por separado.</small>
        </fieldset>
        <label>
          <span>Ubicación habitual</span>
          <select name="location" value={form.location} onChange={change}>
            <option value="">Sin ubicación</option>
            {locations.map((item) => (
              <option key={item._id} value={item._id}>
                {[item.city, item.street].filter(Boolean).join(' · ')}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Estado</span>
          <select name="status" value={form.status} onChange={change}>
            <option value="active">Activo</option>
            <option value="inactive">Inactivo</option>
            <option value="suspended">Suspendido</option>
          </select>
        </label>
        <label className="checkbox-field">
          <span>Usuario activo</span>
          <input type="checkbox" name="isActive" checked={form.isActive} onChange={change} />
        </label>
      </div>

      {error && <div className="alert error">{error}</div>}
      {roles.length === 0 && <div className="alert error">No hay roles activos. Crea primero un rol para poder crear usuarios.</div>}
      <div className="form-actions">
        <button type="button" className="button button-ghost" onClick={onCancel}>Cancelar</button>
        <button className="button" disabled={submitting || roles.length === 0}>
          {submitting ? 'Guardando…' : 'Guardar usuario'}
        </button>
      </div>
    </form>
  );
}
