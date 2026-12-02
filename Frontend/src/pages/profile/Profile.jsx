import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import Skeleton from '../../components/Skeleton.jsx';
import { useAppContext } from '../../context/AppContext.jsx';
import { useLocations } from '../../hooks/useLocations.js';
import useProfile from '../../hooks/useProfile.js';
import { ROUTES } from '../../routes/paths.js';
import ThemeSelector from '../../components/ThemeSelector.jsx';

function getId(value) {
  if (!value) return '';
  return typeof value === 'object' ? String(value._id || '') : String(value);
}

function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'A';

  return `${parts[0][0]}${parts[1]?.[0] || ''}`.toLocaleUpperCase('es-ES');
}

function getLocationLabel(location) {
  return [location?.city, location?.street, location?.postalCode]
    .filter(Boolean)
    .join(' · ') || 'Ubicación actual';
}

function getUserRoleLabels(user) {
  const roles = Array.isArray(user?.roles) ? user.roles : (user?.role ? [user.role] : []);
  return roles.map((role) => {
    const name = typeof role === 'object' ? role?.name : role;
    const normalized = String(name || '').toLowerCase();
    if (normalized === 'admin') return 'Administrador';
    if (normalized === 'buyer') return 'Comprador';
    if (normalized === 'seller') return 'Vendedor';
    return name;
  }).filter(Boolean);
}

export default function Profile() {
  const navigate = useNavigate();
  const locationState = useLocation();
  const { currentUser, logout, hasRole } = useAppContext();
  const isAdmin = hasRole('admin');
  const isSeller = hasRole('seller');
  const {
    profile,
    loading: profileLoading,
    error: profileError,
    loadProfile,
    updateProfile,
    updateAvatar,
    removeAvatar,
    enableSeller
  } = useProfile();
  const {
    items: locations,
    loading: locationsLoading,
    error: locationsError,
    loadAll: loadLocations
  } = useLocations();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    location: ''
  });
  const [saving, setSaving] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarPreviewFailed, setAvatarPreviewFailed] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState(locationState.state?.notice || '');
  const [loggingOut, setLoggingOut] = useState(false);
  const [sellerActivating, setSellerActivating] = useState(false);

  useEffect(() => {
    if (!profile) {
      loadProfile().catch(() => { });
    }
  }, [profile, loadProfile]);

  useEffect(() => {
    if (isAdmin) {
      loadLocations().catch(() => { });
    }
  }, [isAdmin, loadLocations]);

  useEffect(() => {
    if (!profile) return;

    setForm({
      name: profile.name || '',
      phone: profile.phone || '',
      location: getId(profile.location)
    });
  }, [profile]);

  useEffect(() => {
    setAvatarUrl(profile?.avatar?.url || '');
    setAvatarPreviewFailed(false);
  }, [profile?.avatar?.url]);

  const locationOptions = useMemo(() => {
    const activeLocations = locations.filter((location) => location.isActive !== false);
    const currentLocation = profile?.location;

    if (
      currentLocation &&
      typeof currentLocation === 'object' &&
      getId(currentLocation) &&
      !activeLocations.some((location) => getId(location) === getId(currentLocation))
    ) {
      return [currentLocation, ...activeLocations];
    }

    return activeLocations;
  }, [locations, profile]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value
    }));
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

  async function handleEnableSeller() {
    setSellerActivating(true);
    setFormError('');
    setNotice('');
    try {
      await enableSeller({ displayName: profile?.name || '' });
      setNotice('Tu perfil de vendedor ya está activo. Ahora puedes ofrecer productos en ReVendia.');
    } catch (error) {
      setFormError(error.message || 'No se pudo activar el perfil de vendedor.');
    } finally {
      setSellerActivating(false);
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

    if (form.location !== getId(profile?.location)) {
      payload.location = form.location || null;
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

  if (!profile && profileLoading) {
    return <Skeleton variant="form" count={4} />;
  }

  if (!profile) {
    return (
      <section className="profile-page">
        <Link className="back-link" to={isAdmin ? ROUTES.adminProducts : ROUTES.home}>← {isAdmin ? 'Volver al panel' : 'Volver a la tienda'}</Link>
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
        <section className="card profile-logout-section">
          <div>
            <h2>Cerrar sesión</h2>
            <p className="muted">Cierra tu sesión en este dispositivo.</p>
          </div>
          <button
            type="button"
            className="button button-danger"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </button>
        </section>
      </section>
    );
  }

  const displayName = profile.name || currentUser?.email || 'Administrador';

  return (
    <section className="profile-page">
      <Link className="back-link" to={isAdmin ? ROUTES.adminProducts : ROUTES.home}>← {isAdmin ? 'Volver al panel' : 'Volver a la tienda'}</Link>

      <div className="page-header compact">
        <div>
          <p className="eyebrow">CUENTA</p>
          <h1>Mi perfil</h1>
          <p className="muted">Consulta y actualiza la información de tu perfil.</p>
        </div>
      </div>

      <section className="card profile-summary">
        <div className="profile-avatar-large" aria-hidden="true">
          {avatarUrl && !avatarPreviewFailed ? (
            <img
              src={avatarUrl}
              alt=""
              onError={() => setAvatarPreviewFailed(true)}
            />
          ) : getInitials(displayName)}
        </div>
        <div className="profile-summary-copy">
          <h2>{displayName}</h2>
          <p>{currentUser?.email || 'Correo electrónico no disponible'}</p>
          <span className="profile-role">{getUserRoleLabels(currentUser).join(' · ') || 'Sin rol'}</span>
        </div>
      </section>

      {!isAdmin && (
        <section className="card profile-seller-section">
          <div>
            <h2>Vender en ReVendia</h2>
            {isSeller ? (
              <p className="muted">Tu perfil de vendedor está activado. Puedes comprar y vender con la misma cuenta.</p>
            ) : (
              <>
                <p className="muted">Activa tu perfil de vendedor para ofrecer productos sin crear otra cuenta. Seguirás conservando tu perfil de comprador.</p>
                <button
                  type="button"
                  className="button"
                  onClick={handleEnableSeller}
                  disabled={sellerActivating}
                >
                  {sellerActivating ? 'Activando…' : 'Convertirme en vendedor'}
                </button>
              </>
            )}
          </div>
        </section>
      )}

      <section className="card profile-preferences">
        <div className="profile-preferences-copy">
          <h2>Apariencia</h2>
          <p className="muted">Elige cómo quieres ver ReVendia. En automático se utiliza el tema del sistema o navegador.</p>
        </div>
        <ThemeSelector />
      </section>

      <section className="card form-card profile-avatar-form">
        <div className="profile-section-heading">
          <div>
            <h2>Imagen de perfil</h2>
            <p className="muted">Añade una URL de imagen para utilizarla como avatar.</p>
          </div>
        </div>

        <form onSubmit={handleAvatarSubmit}>
          <label>
            <span>URL de la imagen</span>
            <input
              type="url"
              value={avatarUrl}
              onChange={(event) => {
                setAvatarUrl(event.target.value);
                setAvatarPreviewFailed(false);
                setAvatarError('');
              }}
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
            {profile.avatar?.url && (
              <button
                type="button"
                className="button button-ghost profile-avatar-remove"
                onClick={handleRemoveAvatar}
                disabled={avatarSaving}
              >
                Eliminar imagen
              </button>
            )}
          </div>
        </form>
        {avatarError && <ErrorMessage message={avatarError} />}
      </section>

      <ErrorMessage message={formError || profileError} />
      {notice && <div className="alert profile-success" role="status">{notice}</div>}

      <form className="card form-card profile-form" onSubmit={handleSubmit}>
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
              onChange={handleChange}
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
              onChange={handleChange}
              maxLength={40}
              placeholder="Añade tu teléfono"
            />
          </label>

          <label className="full-width">
            <span>Ubicación</span>
            {isAdmin ? (
              <>
                <select
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  disabled={locationsLoading || (locations.length === 0 && !profile.location)}
                >
                  <option value="">Sin ubicación</option>
                  {locationOptions.map((location) => (
                    <option
                      key={location._id}
                      value={location._id}
                      disabled={location.isActive === false}
                    >
                      {getLocationLabel(location)}{location.isActive === false ? ' (inactiva)' : ''}
                    </option>
                  ))}
                </select>
                {locationsLoading && <small className="hint">Cargando ubicaciones…</small>}
                {!locationsLoading && locationsError && (
                  <small className="field-error">
                    No se pudieron cargar las ubicaciones: {locationsError}
                  </small>
                )}
              </>
            ) : (
              <input type="text" value={getLocationLabel(profile.location)} readOnly />
            )}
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
            <input type="text" value={getUserRoleLabels(currentUser).join(' · ') || 'Sin rol'} readOnly />
            <small className="hint">Los roles se asignan según los tipos de cuenta habilitados.</small>
          </label>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="button button-ghost"
            onClick={() => {
              setForm({
                name: profile.name || '',
                phone: profile.phone || '',
                location: getId(profile.location)
              });
              setFormError('');
              setNotice('');
            }}
            disabled={saving}
          >
            Descartar cambios
          </button>
          <button type="submit" disabled={saving || profileLoading} className="button profile-avatar-save" >
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>

      <section className="card profile-logout-section">
        <div>
          <h2>Cerrar sesión</h2>
          <p className="muted">Cierra tu sesión en este dispositivo.</p>
        </div>
        <button
          type="button"
          className="button button-danger"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </button>
      </section>
    </section>
  );
}
