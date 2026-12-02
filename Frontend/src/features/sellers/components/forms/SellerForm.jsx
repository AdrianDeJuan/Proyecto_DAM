import { useEffect, useState } from 'react';
const EMPTY = {
  user: '',
  displayName: '',
  bio: '',
  trustScore: '100',
  trustLevel: 'nuevo',
  totalSales: '0',
  isVerified: false,
  isActive: true
};
const idOf = (value) => value && typeof value === 'object' ? value._id : value;
export default function SellerForm({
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
      user: idOf(initialValues?.user) || '',
      displayName: initialValues?.displayName || '',
      bio: initialValues?.bio || '',
      trustScore: String(initialValues?.trustScore ?? 100),
      trustLevel: initialValues?.trustLevel || 'nuevo',
      totalSales: String(initialValues?.totalSales ?? 0),
      isVerified: initialValues?.isVerified === true,
      isActive: initialValues?.isActive !== false
    });
    setError('');
  }, [initialValues]);
  const users = [...(options.users || [])];
  if (initialValues?.user?._id && !users.some((item) => item._id === initialValues.user._id)) users.unshift(initialValues.user);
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
    const trustScore = Number(form.trustScore);
    const totalSales = Number(form.totalSales);
    if (!form.user) {
      setError('Selecciona un usuario.');
      return;
    }
    if (
      !Number.isFinite(trustScore) ||
      trustScore < 0 ||
      trustScore > 100 ||
      !Number.isInteger(totalSales) ||
      totalSales < 0
    ) {
      setError('La confianza debe estar entre 0 y 100 y las ventas ser un entero no negativo.');
      return;
    }
    setError('');
    const payload = {
      user: form.user,
      displayName: form.displayName.trim() || null,
      bio: form.bio.trim(),
      trustScore,
      trustLevel: form.trustLevel,
      totalSales,
      isVerified: form.isVerified,
      isActive: form.isActive
    };
    if (initialValues && String(idOf(initialValues.user)) === String(form.user)) delete payload.user;
    await onSubmit(payload);
  }
  return <form
    className="card form-card"
    onSubmit={submit}>
    <div className="form-grid">
      <label>
        <span>{initialValues ? 'Cuenta asociada' : 'Cuenta compradora *'}</span>
        <select
          name="user"
          disabled={Boolean(initialValues)}
          value={form.user}
          onChange={change}
          required>
          <option value="">Selecciona un usuario</option>
          {users.map((item) => <option
            key={item._id}
            value={item._id}>{item.name} · {item.email}</option>)}
        </select>
        {initialValues && <small className="hint">La cuenta propietaria no se puede cambiar después de crear el perfil comercial.</small>}
      </label>
      <label>
        <span>Nombre público</span>
        <input
          name="displayName"
          value={form.displayName}
          onChange={change}
          maxLength="120" />
      </label>
      <label>
        <span>Puntuación de confianza</span>
        <input
          type="number"
          name="trustScore"
          min="0"
          max="100"
          step="1"
          value={form.trustScore}
          onChange={change} />
      </label>
      <label>
        <span>Nivel</span>
        <select
          name="trustLevel"
          value={form.trustLevel}
          onChange={change}>
          <option value="nuevo">Nuevo</option>
          <option value="verificado">Verificado</option>
          <option value="vendedor_confiable">Vendedor confiable</option>
          <option value="top_vendedor">Top vendedor</option>
        </select>
      </label>
      <label>
        <span>Ventas totales</span>
        <input
          type="number"
          name="totalSales"
          min="0"
          step="1"
          value={form.totalSales}
          onChange={change} />
      </label>
      <label className="checkbox-field">
        <span>Verificado</span>
        <input
          type="checkbox"
          name="isVerified"
          checked={form.isVerified}
          onChange={change} />
      </label>
      <label className="checkbox-field">
        <span>Vendedor activo</span>
        <input
          type="checkbox"
          name="isActive"
          checked={form.isActive}
          onChange={change} />
      </label>
      <label className="full-width">
        <span>Biografía</span>
        <textarea
          name="bio"
          rows="4"
          value={form.bio}
          onChange={change}
          maxLength="2000" />
      </label>
    </div>
    {error && <div className="alert error">{error}</div>}
    {users.length === 0 && (
      <div className="alert error">
        No hay cuentas compradoras activas sin un perfil de vendedor asociado.
      </div>
    )}
    <div className="form-actions">
      <button
        type="button"
        className="button button-ghost"
        onClick={onCancel}>Cancelar</button>
      <button
        className="button"
        disabled={submitting || users.length === 0}>
        {submitting ? 'Guardando…' : 'Guardar vendedor'}
      </button>
    </div>
  </form>;
}
