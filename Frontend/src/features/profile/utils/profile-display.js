export function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'A';

  return `${parts[0][0]}${parts[1]?.[0] || ''}`.toLocaleUpperCase('es-ES');
}

export function getUserRoleLabels(user) {
  const roles = Array.isArray(user?.roles)
    ? user.roles
    : (user?.role ? [user.role] : []);

  return roles.map((role) => {
    const name = typeof role === 'object' ? role?.name : role;
    const normalized = String(name || '').toLowerCase();

    if (normalized === 'admin') return 'Administrador';
    if (normalized === 'buyer') return 'Comprador';
    if (normalized === 'seller') return 'Vendedor';

    return name;
  }).filter(Boolean);
}
