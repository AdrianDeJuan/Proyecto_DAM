import { apiGet, apiPatch, apiPost } from './api';

const basePath = '/categories';

export const getAllCategories = () => apiGet(basePath);
export const getDeletedCategories = () => apiGet(`${basePath}/deleted`);
export const getCategoryById = (id) => apiGet(`${basePath}/${encodeURIComponent(id)}`);
export const getCategoryBySlug = (slug) => apiGet(`${basePath}/slug/${encodeURIComponent(slug)}`);
export const createCategory = (payload) => apiPost(basePath, payload);
export const updateCategory = (id, payload) => apiPatch(`${basePath}/${encodeURIComponent(id)}`, payload);
export const softDeleteCategory = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`);
export const restoreCategory = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`);
export const setCategoryActive = (id, isActive) => apiPatch(`${basePath}/${encodeURIComponent(id)}/is-active`, { isActive });
