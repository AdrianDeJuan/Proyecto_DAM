import { apiGet, apiGetWithMeta } from './api';

const basePath = '/shop';

/**
 * Obtiene categorías y productos recientes para la página principal.
 */
export async function getShopHome({ signal } = {}) {
  return apiGet(`${basePath}/home`, { skipAuth: true, signal });
}

function buildProductsQuery(params = {}) {
  const query = new URLSearchParams();
  const simpleParams = [
    'search',
    'category',
    'sellerId',
    'locationId',
    'minPrice',
    'maxPrice',
    'sort',
    'page',
    'limit'
  ];

  simpleParams.forEach((key) => {
    const value = params[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value).trim());
    }
  });

  Object.entries(params.variantAttributes || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(`attribute_${key}`, String(value).trim());
    }
  });

  return query.toString();
}

/**
 * Obtiene el catálogo. Conserva los metadatos de paginación que el backend
 * devuelve fuera de data, y permite cancelar peticiones obsoletas.
 */
export async function getShopProducts(params = {}, { signal } = {}) {
  const queryString = buildProductsQuery(params);
  const path = queryString
    ? `${basePath}/products?${queryString}`
    : `${basePath}/products`;

  const response = await apiGetWithMeta(path, {
    skipAuth: true,
    signal
  });

  return {
    data: Array.isArray(response?.data) ? response.data : [],
    pagination: response?.pagination || {
      total: 0,
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 12,
      totalPages: 0
    }
  };
}

/**
 * Obtiene el detalle público de un producto mediante su slug.
 */
export async function getShopProductBySlug(slug, { signal } = {}) {
  return apiGet(
    `${basePath}/products/${encodeURIComponent(slug)}`,
    { skipAuth: true, signal }
  );
}
