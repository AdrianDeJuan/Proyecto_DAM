import { getUserRoleLabels } from '../utils/profile-display.js';

export default function ProfileDetailsForm({
  form,
  currentUser,
  saving,
  profileLoading,
  onChange,
  onSubmit,
  onReset
}) {
  return (
    <form className="card form-card profile-form" onSubmit={onSubmit}>
      <div className="profile-section-heading">
        <div>
          <h2>Información personal</h2>
          <p className="muted">Estos datos pertenecen a tu perfil.</p>
        </div>
      </div>

      <div className="form-grid">
        <label>
          <span>Nombre completo *</span>
          <input
            type="text"
            name="name"
            value={form.name}
            onChange={onChange}
            minLength={2}
            maxLength={120}
            required
          />
        </label>

        <label>
          <span>Teléfono</span>
          <input
            type="tel"
            name="phone"
            value={form.phone}
            onChange={onChange}
            maxLength={40}
            placeholder="Añade tu teléfono"
          />
        </label>
      </div>

      <div className="profile-section-heading profile-account-heading">
        <div>
          <h2>Información de la cuenta</h2>
          <p className="muted">Estos datos identifican tu cuenta de ReVendia.</p>
        </div>
      </div>

      <div className="form-grid">
        <label>
          <span>Correo electrónico</span>
          <input type="email" value={currentUser?.email || ''} readOnly />
          <small className="hint">El correo no se modifica desde el perfil.</small>
        </label>
        <label>
          <span>Roles</span>
          <input
            type="text"
            value={getUserRoleLabels(currentUser).join(' · ') || 'Sin rol'}
            readOnly
          />
          <small className="hint">Los roles se asignan según los tipos de cuenta habilitados.</small>
        </label>
      </div>

      <div className="form-actions">
        <button
          type="button"
          className="button button-ghost"
          onClick={onReset}
          disabled={saving}
        >
          Descartar cambios
        </button>
        <button
          type="submit"
          disabled={saving || profileLoading}
          className="button profile-avatar-save"
        >
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  );
}
