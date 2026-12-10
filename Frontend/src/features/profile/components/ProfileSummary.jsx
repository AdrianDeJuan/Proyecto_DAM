import { getInitials, getUserRoleLabels } from '../utils/profile-display.js';

export default function ProfileSummary({
  profile,
  currentUser,
  avatarUrl,
  avatarPreviewFailed,
  onAvatarError
}) {
  const displayName = profile?.name || currentUser?.email || 'Administrador';

  return (
    <section className="card profile-summary">
      <div className="profile-avatar-large" aria-hidden="true">
        {avatarUrl && !avatarPreviewFailed ? (
          <img src={avatarUrl} alt="" onError={onAvatarError} />
        ) : getInitials(displayName)}
      </div>
      <div className="profile-summary-copy">
        <h2>{displayName}</h2>
        <p>{currentUser?.email || 'Correo electrónico no disponible'}</p>
        <span className="profile-role">
          {getUserRoleLabels(currentUser).join(' · ') || 'Sin rol'}
        </span>
      </div>
    </section>
  );
}
