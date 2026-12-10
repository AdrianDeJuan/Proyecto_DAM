import ThemeSelector from '../../components/ThemeSelector.jsx';
import LoginForm from '../../features/auth/components/LoginForm.jsx';

export default function LoginPage() {
  return (
    <main className="auth-page">
      <div className="auth-theme-control">
        <ThemeSelector />
      </div>
      <LoginForm />
    </main>
  );
}
