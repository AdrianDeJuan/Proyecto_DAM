const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    }
  });

  let body = null;
  try {
    body = await response.json();
  } catch {
    // Permite respuestas vacías o que no sean JSON.
  }

  if (!response.ok || body?.success === false) {
    const message = body?.error?.message || body?.message || `Error ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.code = body?.error?.code;
    error.details = body?.error?.details || [];
    throw error;
  }

  return body?.data;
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
