export function normalizeAdminSearch(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function matchesAdminSearch(values, query) {
  const normalizedQuery = normalizeAdminSearch(query);
  if (!normalizedQuery) return true;

  return values.some((value) => (
    normalizeAdminSearch(value).includes(normalizedQuery)
  ));
}

export function countActiveAdminFilters(filters) {
  return Object.values(filters).filter((value) => {
    if (typeof value === 'string') return value.trim() !== '' && value !== 'all';
    return value !== null && value !== undefined;
  }).length;
}
