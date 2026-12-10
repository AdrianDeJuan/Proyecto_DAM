import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import Skeleton from '../../components/Skeleton.jsx';
import { useAppContext } from '../../context/AppContext.jsx';
import useProfile from '../../hooks/useProfile.js';
import { ROUTES } from '../../routes/paths.js';
import ThemeSelector from '../../components/ThemeSelector.jsx';
import ProfileSummary from '../../features/profile/components/ProfileSummary.jsx';
import ProfileAvatarForm from '../../features/profile/components/ProfileAvatarForm.jsx';
import ProfileDetailsForm from '../../features/profile/components/ProfileDetailsForm.jsx';
import ProfileLogoutSection from '../../features/profile/components/ProfileLogoutSection.jsx';

export default function ProfilePage() {
  const navigate = useNavigate();
  const locationState = useLocation();
  const { currentUser, logout, hasRole } = useAppContext();
  const isAdmin = hasRole('admin');
  const {
    profile,
    loading: profileLoading,
    error: profileError,
    loadProfile,
    updateProfile,
    updateAvatar,
    removeAvatar
  } = useProfile();

  const [form, setForm] = useState({ name: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarPreviewFailed, setAvatarPreviewFailed] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState(locationState.state?.notice || '');
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!profile) {
      loadProfile().catch(() => { });
    }
  }, [profile, loadProfile]);

  useEffect(() => {
    if (!profile) return;

    setForm({
      name: profile.name || '',
      phone: profile.phone || ''
    });
  }, [profile]);

  useEffect(() => {
    setAvatarUrl(profile?.avatar?.url || '');
    setAvatarPreviewFailed(false);
  }, [profile?.avatar?.url]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFormError('');
    setNotice('');
  }

  async function handleAvatarSubmit(event) {
    event.preventDefault();
    setAvatarError('');
    setNotice('');

    const url = avatarUrl.trim();
    if (!url) {
      setAvatarError('Introduce la URL de la imagen.');
      return;
    }

    try {
      new URL(url);
      if (!/^https?:\/\//i.test(url)) {
        throw new Error('La URL debe utilizar HTTP o HTTPS.');
      }
    } catch (error) {
      setAvatarError(error.message || 'Introduce una URL válida.');
      return;
    }

    setAvatarSaving(true);
    try {
      await updateAvatar(url);
      setNotice('La imagen de perfil se ha actualizado correctamente.');
    } catch (error) {
      setAvatarError(error.message || 'No se pudo actualizar la imagen de perfil.');
    } finally {
      setAvatarSaving(false);
    }
  }

  async function handleRemoveAvatar() {
    setAvatarError('');
    setNotice('');
    setAvatarSaving(true);

    try {
      await removeAvatar();
      setAvatarUrl('');
      setAvatarPreviewFailed(false);
      setNotice('Se ha eliminado la imagen de perfil.');
    } catch (error) {
      setAvatarError(error.message || 'No se pudo eliminar la imagen de perfil.');
    } finally {
      setAvatarSaving(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    const result = await logout();
    navigate(ROUTES.home, {
      replace: true,
      state: result.revoked
        ? { notice: 'Has cerrado sesión correctamente.' }
        : { warning: 'La sesión se ha cerrado en este navegador, pero no se pudo confirmar la revocación en el servidor.' }
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setNotice('');

    const name = form.name.trim();
    if (name.length < 2) {
      setFormError('El nombre debe tener al menos 2 caracteres.');
      return;
    }

    const payload = {};
    if (name !== (profile?.name || '')) {
      payload.name = name;
    }

    const phone = form.phone.trim() || null;
    if (phone !== (profile?.phone || null)) {
      payload.phone = phone;
    }

    if (!Object.keys(payload).length) {
      setNotice('No hay cambios que guardar.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile(payload);
      setNotice('Tu perfil se ha actualizado correctamente.');
    } catch (error) {
      setFormError(error.message || 'No se pudo actualizar el perfil.');
    } finally {
      setSaving(false);
    }
  }

  function handleResetForm() {
    setForm({
      name: profile?.name || '',
      phone: profile?.phone || ''
    });
    setFormError('');
    setNotice('');
  }

  const backPath = isAdmin ? ROUTES.adminProducts : ROUTES.home;
  const backLabel = isAdmin ? 'Volver al panel' : 'Volver a la tienda';

  if (!profile && profileLoading) {
    return <Skeleton variant="form" count={4} />;
  }

  if (!profile) {
    return (
      <section className="profile-page">
        <Link className="back-link" to={backPath}>← {backLabel}</Link>
        <div className="page-header compact">
          <div>
            <p className="eyebrow">CUENTA</p>
            <h1>Mi perfil</h1>
          </div>
        </div>
        <ErrorMessage message={profileError || 'No se ha podido cargar tu perfil.'} />
        <button
          type="button"
          className="button"
          onClick={() => loadProfile().catch(() => { })}
          disabled={profileLoading}
        >
          {profileLoading ? 'Cargando…' : 'Reintentar'}
        </button>
        <ProfileLogoutSection
          loggingOut={loggingOut}
          onLogout={handleLogout}
        />
      </section>
    );
  }

  return (
    <section className="profile-page">
      <Link className="back-link" to={backPath}>← {backLabel}</Link>

      <div className="page-header compact">
        <div>
          <p className="eyebrow">CUENTA</p>
          <h1>Mi perfil</h1>
          <p className="muted">Consulta y actualiza la información de tu perfil.</p>
        </div>
      </div>

      <ProfileSummary
        profile={profile}
        currentUser={currentUser}
        avatarUrl={avatarUrl}
        avatarPreviewFailed={avatarPreviewFailed}
        onAvatarError={() => setAvatarPreviewFailed(true)}
      />

      <section className="card profile-preferences">
        <div className="profile-preferences-copy">
          <h2>Apariencia</h2>
          <p className="muted">Elige cómo quieres ver ReVendia. En automático se utiliza el tema del sistema o navegador.</p>
        </div>
        <ThemeSelector />
      </section>

      <ProfileAvatarForm
        profile={profile}
        avatarUrl={avatarUrl}
        avatarSaving={avatarSaving}
        avatarError={avatarError}
        onUrlChange={(event) => {
          setAvatarUrl(event.target.value);
          setAvatarPreviewFailed(false);
          setAvatarError('');
        }}
        onSubmit={handleAvatarSubmit}
        onRemove={handleRemoveAvatar}
      />

      <ErrorMessage message={formError || profileError} />
      {notice && <div className="alert profile-success" role="status">{notice}</div>}

      <ProfileDetailsForm
        form={form}
        currentUser={currentUser}
        saving={saving}
        profileLoading={profileLoading}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleResetForm}
      />

      <ProfileLogoutSection
        loggingOut={loggingOut}
        onLogout={handleLogout}
      />
    </section>
  );
}
