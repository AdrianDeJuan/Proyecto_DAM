import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import ThemeSelector from '../../components/ThemeSelector.jsx';
import { useAppContext } from '../../context/AppContext.jsx';
import { ROUTES } from '../../routes/paths.js';

export default function Register() {
  const navigate = useNavigate();
  const { currentUser, authLoading, register, hasRole } = useAppContext();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    isSeller: false
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (authLoading) {
    return (
      <main className="auth-page">
        <div className="auth-theme-control"><ThemeSelector /></div>
        <div className="auth-card card"><p className="muted">Comprobando la sesión…</p></div>
      </main>
    );
  }

  if (currentUser) {
    const target = hasRole('admin')
      ? ROUTES.adminProducts
      : ROUTES.profile;
    return <Navigate to={target} replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    if (form.password.length < 12) {
      setError('La contraseña debe tener al menos 12 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
        isSeller: form.isSeller
      });

      navigate(ROUTES.profile, {
        replace: true,
        state: { notice: 'Tu cuenta se ha creado correctamente.' }
      });
    } catch (registerError) {
      setError(registerError.message || 'No se ha podido crear la cuenta.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-theme-control"><ThemeSelector /></div>
      <section className="auth-card card">
        <Link to={ROUTES.home} className="auth-brand auth-brand-link">
          <span className="brand-mark">R</span>
          <span>ReVendia</span>
        </Link>

        <p className="eyebrow">ÚNETE A REVENDIA</p>
        <h1>Crear cuenta</h1>
        <p className="muted auth-description">
          Regístrate para tener tu propio perfil y explorar ReVendia.
        </p>

        <ErrorMessage message={error} />

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="register-name">
            Nombre completo
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              minLength={2}
              maxLength={120}
              value={form.name}
              onChange={handleChange}
              required
              disabled={submitting}
            />
          </label>

          <label htmlFor="register-email">
            Correo electrónico
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={200}
              value={form.email}
              onChange={handleChange}
              required
              disabled={submitting}
            />
          </label>

          <label htmlFor="register-phone">
            Teléfono <span className="auth-optional">(opcional)</span>
            <input
              id="register-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={40}
              value={form.phone}
              onChange={handleChange}
              disabled={submitting}
            />
          </label>

          <label htmlFor="register-password">
            Contraseña
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              value={form.password}
              onChange={handleChange}
              required
              disabled={submitting}
            />
            <small className="hint">Utiliza al menos 12 caracteres.</small>
          </label>

          <label htmlFor="register-confirm-password">
            Repetir contraseña
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              value={form.confirmPassword}
              onChange={handleChange}
              required
              disabled={submitting}
            />
          </label>

          <label className="checkbox-field register-seller-option">
            <input
              type="checkbox"
              name="isSeller"
              checked={form.isSeller}
              onChange={(event) => setForm((current) => ({
                ...current,
                isSeller: event.target.checked
              }))}
              disabled={submitting}
            />
            <span>
              También quiero vender productos
              <small className="hint">Crearás tu cuenta como comprador y tendrás también un perfil de vendedor.</small>
            </span>
          </label>

          <button className="button auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Creando cuenta…' : 'Registrarme'}
          </button>
        </form>

        <p className="auth-footnote">
          ¿Ya tienes cuenta? <Link to={ROUTES.login}>Iniciar sesión</Link>
        </p>
        <p className="auth-footnote auth-role-note">
          Las cuentas nuevas se registran con el rol de comprador.
        </p>
      </section>
    </main>
  );
}
