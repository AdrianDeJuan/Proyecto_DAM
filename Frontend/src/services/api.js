export const ACCESS_TOKEN_KEY = 'revendia.accessToken';
export const AUTH_USER_KEY = 'revendia.authUser';
export const AUTH_SESSION_EXPIRED_EVENT = 'revendia:session-expired';

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3200/api'
).replace(/\/$/, '');

function getStoredToken() {
  try {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

function notifySessionExpired() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT));
  }
}

async function request(path, options = {}, authOptions = {}) {
  const token = authOptions.skipAuth
    ? null
    : (authOptions.token || getStoredToken());

  const headers = {
    ...(options.body !== undefined
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(options.headers || {})
  };

  // El token de sesión siempre prevalece sobre cualquier Authorization
  // añadido accidentalmente por una llamada individual.
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (authOptions.skipAuth) {
    delete headers.Authorization;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers
  });

  if (response.status === 204) {
    return null;
  }

  let body = null;

  try {
    body = await response.json();
  } catch {
    // Permite respuestas vacías o que no sean JSON.
  }

  if (response.status === 401 && token) {
    notifySessionExpired();
  }

  if (!response.ok || body?.success === false) {
    const message = body?.error?.message
      || body?.message
      || `Error ${response.status}`;
    const details = Array.isArray(body?.error?.details)
      ? body.error.details
      : [];
    const detailText = details
      .map((item) => [
        item.field,
        item.message || item.value
      ].filter(Boolean).join(': '))
      .filter(Boolean)
      .join('; ');
    const error = new Error(
      detailText ? `${message}: ${detailText}` : message
    );

    error.status = response.status;
    error.code = body?.error?.code;
    error.details = details;
    error.url = `${API_URL}${path}`;

    throw error;
  }

  // El backend responde { success, data, error }.
  // También admitimos controladores que devuelven directamente los datos.
  if (authOptions.includeMeta) {
    return body;
  }

  return body && Object.prototype.hasOwnProperty.call(body, 'data')
    ? body.data
    : body;
}

export const apiGet = (path, authOptions = {}) => request(
  path,
  { method: 'GET', ...(authOptions.signal ? { signal: authOptions.signal } : {}) },
  authOptions
);

// Conserva el envelope completo cuando la respuesta incluye metadatos
// (por ejemplo, la paginación de Shop junto a data).
export const apiGetWithMeta = (path, authOptions = {}) => request(
  path,
  { method: 'GET', ...(authOptions.signal ? { signal: authOptions.signal } : {}) },
  { ...authOptions, includeMeta: true }
);

export const apiPost = (path, data, authOptions = {}) => request(
  path,
  {
    method: 'POST',
    ...(data !== undefined
      ? { body: JSON.stringify(data) }
      : {}),
    ...(authOptions.signal ? { signal: authOptions.signal } : {})
  },
  authOptions
);

export const apiPatch = (path, data, authOptions) => request(
  path,
  {
    method: 'PATCH',
    ...(data !== undefined
      ? { body: JSON.stringify(data) }
      : {})
  },
  authOptions
);

export const apiDelete = (path, authOptions) => request(
  path,
  { method: 'DELETE' },
  authOptions
);
