import ThemeSelector from '../../components/ThemeSelector.jsx';
import RegisterForm from '../../features/auth/components/RegisterForm.jsx';

export default function RegisterPage() {
  return (
    <main className="auth-page">
      <div className="auth-theme-control">
        <ThemeSelector />
      </div>
      <RegisterForm />
    </main>
  );
}
