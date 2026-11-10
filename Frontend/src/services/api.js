const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    }
  });

  if (response.status === 204) return null;

  let body = null;
  try {
    body = await response.json();
  } catch {
    // Permite respuestas vacías o que no sean JSON.
  }

  if (
    !response.ok ||
    body?.success === false
  ) {
    const message = body?.error?.message || body?.message || `Error ${response.status}`;
    const details = Array.isArray(body?.error?.details) ? body.error.details : [];
    const detailText = details
      .map((item) => [item.field,
      item.message || item.value].filter(Boolean).join(': '))
      .filter(Boolean)
      .join('; ');
    const error = new Error(detailText ? `${message}: ${detailText}` : message);
    error.status = response.status;
    error.code = body?.error?.code;
    error.details = details;
    error.url = `${API_URL}${path}`;
    throw error;
  }

  // El backend actual responde { success, data, error }. Esta alternativa
  // también admite controladores antiguos que devuelven directamente el array.
  return body && Object.prototype.hasOwnProperty.call(body, 'data') ? body.data : body;
}

export const apiGet = (path) => request(path);
export const apiPost = (path, data) => request(path, {
  method: 'POST',
  body: JSON.stringify(data)
});
export const apiPatch = (path, data) => request(path, {
  method: 'PATCH',
  ...(data !== undefined ? { body: JSON.stringify(data) } : {})
});
