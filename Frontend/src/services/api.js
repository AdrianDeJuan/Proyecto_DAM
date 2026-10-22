const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  let body = null;
  try {
    body = await response.json();
  } catch {
    // Respuestas vacías o no JSON.
  }

  if (!response.ok || body?.success === false) {
    const message = body?.error?.message || body?.message || `Error ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.code = body?.error?.code;
    error.details = body?.error?.details || [];
    throw error;
  }

  return body;
}

function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

export const productsApi = {
  list: async (params = {}) => {
    const body = await request(`/products${buildQuery(params)}`);
    return {
      items: body.data || [],
      pagination: body.pagination || {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false
      }
    };
  },

  get: async (id) => {
    const body = await request(`/products/${encodeURIComponent(id)}`);
    return body.data;
  },

  create: async (data) => {
    const body = await request('/products', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    return body.data;
  },

  update: async (id, data) => {
    const body = await request(`/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
    return body.data;
  },

  softDelete: async (id) => {
    const body = await request(`/products/${encodeURIComponent(id)}/soft-delete`, {
      method: 'PATCH'
    });
    return body.data;
  },

  setIsActive: async (id, isActive) => {
    const body = await request(`/products/${encodeURIComponent(id)}/is-active`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive })
    });
    return body.data;
  },

  changeStatus: async (id, status) => {
    const body = await request(`/products/${encodeURIComponent(id)}/change-status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    return body.data;
  },

  restoreDelete: async (id) => {
    const body = await request(`/products/${encodeURIComponent(id)}/restore-delete`, {
      method: 'PATCH'
    });
    return body.data;
  }
};
