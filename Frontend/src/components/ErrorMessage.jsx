/**
 * Mensaje de error reutilizable para páginas y formularios.
 * Si no recibe mensaje ni contenido, no renderiza nada.
 */
export default function ErrorMessage({
  message,
  children,
  className = 'alert error',
  role = 'alert'
}) {
  if (!message && !children) {
    return null;
  }

  return (
    <div className={className} role={role}>
      {message && <span>{message}</span>}
      {children}
    </div>
  );
}
