import { useState } from 'react';
import {
  Navigate,
  useLocation,
  useNavigate,
  Link
} from 'react-router-dom';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import { ROUTES } from '../../routes/paths.js';
import { useAppContext } from '../../context/AppContext.jsx';
import ThemeSelector from '../../components/ThemeSelector.jsx';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    currentUser,
    authLoading,
    login,
    hasRole
  } = useAppContext();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (authLoading) {
    return (
      <main className="auth-page">
        <div className="auth-theme-control">
          <ThemeSelector />
        </div>
        <div className="auth-card">
          <p className="muted">Comprobando la sesión...</p>
        </div>
      </main>
    );
  }

  if (currentUser) {
    const target = hasRole('admin')
      ? ROUTES.adminProducts
      : ROUTES.home;
    return <Navigate to={target} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Introduce tu correo electrónico y contraseña.');
      return;
    }

    setSubmitting(true);

    try {
      const signedInUser = await login({
        email: email.trim().toLowerCase(),
        password
      });

      const isAdmin = Array.isArray(signedInUser?.roles)
        ? signedInUser.roles.includes('admin')
        : signedInUser?.role === 'admin';
      const requestedPath = location.state?.from?.pathname;
      const safeRequestedPath = requestedPath
        && requestedPath !== ROUTES.login
        && (isAdmin || requestedPath === ROUTES.profile || requestedPath === ROUTES.home);
      const target = safeRequestedPath
        ? requestedPath
        : (isAdmin ? ROUTES.adminProducts : ROUTES.home);

      navigate(target, { replace: true });
    } catch (loginError) {
      setError(loginError.message || 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-theme-control">
        <ThemeSelector />
      </div>

      <section className="auth-card card">
        <div className="auth-brand">
          <span className="brand-mark">R</span>
          <span>ReVendia</span>
        </div>

        <p className="eyebrow">TU CUENTA REVENDIA</p>
        <h1>Iniciar sesión</h1>
        <p className="muted auth-description">
          Introduce tus credenciales para acceder a tu cuenta.
        </p>

        {location.state?.notice && (
          <p className="auth-notice auth-notice-success" role="status">
            {location.state.notice}
          </p>
        )}

        {location.state?.warning && (
          <p className="auth-notice auth-notice-warning" role="status">
            {location.state.warning}
          </p>
        )}

        <ErrorMessage message={error} />

        <form
          className="auth-form"
          onSubmit={handleSubmit}
        >
          <label htmlFor="login-email">
            Correo electrónico
            <input
              id="login-email"
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="tu@email.com"
              required
              disabled={submitting}
            />
          </label>

          <label htmlFor="login-password">
            Contraseña
            <input
              id="login-password"
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Tu contraseña"
              required
              disabled={submitting}
            />
          </label>

          <button
            className="button auth-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Comprobando…' : 'Iniciar sesión'}
          </button>
        </form>

        <p className="auth-footnote">
          ¿Todavía no tienes cuenta? <Link to={ROUTES.register}>Registrarse</Link>
        </p>
      </section>
    </main>
  );
}
