import ErrorMessage from '../../../components/ErrorMessage.jsx';

export default function ProfileAvatarForm({
  profile,
  avatarUrl,
  avatarSaving,
  avatarError,
  onUrlChange,
  onSubmit,
  onRemove
}) {
  return (
    <section className="card form-card profile-avatar-form">
      <div className="profile-section-heading">
        <div>
          <h2>Imagen de perfil</h2>
          <p className="muted">Añade una URL de imagen para utilizarla como avatar.</p>
        </div>
      </div>

      <form onSubmit={onSubmit}>
        <label>
          <span>URL de la imagen</span>
          <input
            type="url"
            value={avatarUrl}
            onChange={onUrlChange}
            placeholder="https://ejemplo.com/mi-imagen.jpg"
            maxLength={2048}
          />
          <small className="hint">
            La imagen se guardará en la colección Images asociada a tu usuario.
          </small>
        </label>

        <div className="profile-avatar-actions">
          <button
            type="submit"
            className="button profile-avatar-save"
            disabled={avatarSaving || !avatarUrl.trim()}
          >
            <span aria-hidden="true">✓</span>
            {avatarSaving ? 'Guardando…' : 'Guardar imagen'}
          </button>
          {profile?.avatar?.url && (
            <button
              type="button"
              className="button button-ghost profile-avatar-remove"
              onClick={onRemove}
              disabled={avatarSaving}
            >
              Eliminar imagen
            </button>
          )}
        </div>
      </form>

      {avatarError && <ErrorMessage message={avatarError} />}
    </section>
  );
}
