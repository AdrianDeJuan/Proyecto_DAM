export function getUserRoles(user) {
  if (Array.isArray(user?.roles)) return user.roles;
  return user?.role ? [user.role] : [];
}

export function hasRole(user, roleName) {
  return getUserRoles(user).some(
    (role) => String(role?.name || role).toLowerCase() === String(roleName).toLowerCase()
  );
}

export function getPrimaryRole(roles = []) {
  const names = roles.map((role) => String(role?.name || role).toLowerCase());
  if (names.includes('admin')) return 'admin';
  if (names.includes('buyer')) return 'buyer';
  return names[0] || null;
}
