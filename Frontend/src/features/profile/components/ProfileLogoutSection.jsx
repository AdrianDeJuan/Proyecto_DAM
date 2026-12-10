export default function ProfileLogoutSection({ loggingOut, onLogout }) {
  return (
    <section className="card profile-logout-section">
      <div>
        <h2>Cerrar sesión</h2>
        <p className="muted">Cierra tu sesión en este dispositivo.</p>
      </div>
      <button
        type="button"
        className="button button-danger"
        onClick={onLogout}
        disabled={loggingOut}
      >
        {loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
      </button>
    </section>
  );
}
