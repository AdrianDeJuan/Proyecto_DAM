import { useState } from 'react';
import {
  Navigate,
  useLocation,
  useNavigate
} from 'react-router-dom';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import { useAppContext } from '../../context/AppContext.jsx';
import ThemeSelector from '../../components/ThemeSelector.jsx';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    currentUser,
    authLoading,
    login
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

  if (String(currentUser?.role || '').toLowerCase() === 'admin') {
    return (
      <Navigate
        to="/admin/products"
        replace
      />
    );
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
      await login({
        email: email.trim().toLowerCase(),
        password
      });

      const requestedPath = location.state?.from?.pathname;
      const target = requestedPath && requestedPath !== '/login'
        ? requestedPath
        : '/admin/products';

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

        <p className="eyebrow">PANEL DE ADMINISTRACIÓN</p>
        <h1>Iniciar sesión</h1>
        <p className="muted auth-description">
          Introduce las credenciales de tu cuenta administradora para continuar.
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
              placeholder="admin@revendia.com"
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
            {submitting ? 'Comprobando…' : 'Entrar al panel'}
          </button>
        </form>

        <p className="auth-footnote">
          Acceso reservado a cuentas con rol de administrador.
        </p>
      </section>
    </main>
  );
}
