import { useEffect, useState } from 'react';
const EMPTY = {
  user: '',
  initialLocationCity: '',
  initialLocationStreet: '',
  initialLocationPostalCode: '',
  displayName: '',
  bio: '',
  trustScore: '100',
  trustLevel: 'nuevo',
  totalSales: '0',
  isVerified: false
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
      initialLocationCity: '',
      initialLocationStreet: '',
      initialLocationPostalCode: '',
      displayName: initialValues?.displayName || '',
      bio: initialValues?.bio || '',
      trustScore: String(initialValues?.trustScore ?? 100),
      trustLevel: initialValues?.trustLevel || 'nuevo',
      totalSales: String(initialValues?.totalSales ?? 0),
      isVerified: initialValues?.isVerified === true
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
    if (!initialValues && !form.initialLocationCity.trim()) {
      setError('Indica la ciudad del primer punto de venta.');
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
      ...(!initialValues ? { initialLocation: {
        city: form.initialLocationCity.trim(),
        street: form.initialLocationStreet.trim(),
        postalCode: form.initialLocationPostalCode.trim(),
        country: 'España'
      } } : {}),
      displayName: form.displayName.trim() || null,
      bio: form.bio.trim(),
      trustScore,
      trustLevel: form.trustLevel,
      totalSales,
      isVerified: form.isVerified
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
      {!initialValues && (
        <div className="full-width register-location-fields">
          <h3>Primer punto de venta *</h3>
          <label>
            <span>Ciudad *</span>
            <input name="initialLocationCity" value={form.initialLocationCity} onChange={change} maxLength={120} required />
          </label>
          <label>
            <span>Calle / dirección</span>
            <input name="initialLocationStreet" value={form.initialLocationStreet} onChange={change} maxLength={200} />
          </label>
          <label>
            <span>Código postal</span>
            <input name="initialLocationPostalCode" value={form.initialLocationPostalCode} onChange={change} maxLength={20} />
          </label>
          <small className="hint">El backend obtendrá las coordenadas utilizando Geoapify.</small>
        </div>
      )}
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
