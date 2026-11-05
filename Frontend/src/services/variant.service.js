import { apiGet, apiPatch, apiPost } from './api';

const basePath = '/variants';

export const getAllVariants = () => apiGet(basePath);
export const getDeletedVariants = () => apiGet(`${basePath}/deleted`);
export const getVariantById = (id) => apiGet(`${basePath}/${encodeURIComponent(id)}`);
export const getVariantBySku = (sku) => apiGet(`${basePath}/sku/${encodeURIComponent(sku)}`);
export const getVariantsByProduct = (productId) => apiGet(`${basePath}/product/${encodeURIComponent(productId)}`);

export async function getVariantFormOptions() {
  const products = await apiGet('/products');
  return {
    products: (products || []).filter((product) => product.isActive !== false && !product.deletedAt)
  };
}
export const createVariant = (payload) => apiPost(basePath, payload);
export const updateVariant = (id, payload) => apiPatch(`${basePath}/${encodeURIComponent(id)}`, payload);
export const softDeleteVariant = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`);
export const restoreVariant = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`);
export const setVariantActive = (id, isActive) => apiPatch(`${basePath}/${encodeURIComponent(id)}/is-active`, { isActive });
export const changeVariantStatus = (id, status) => apiPatch(`${basePath}/${encodeURIComponent(id)}/change-status`, { status });
