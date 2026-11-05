import { apiGet, apiPatch, apiPost } from './api';

const basePath = '/roles';

export const getAllRoles = () => apiGet(basePath);
export const getDeletedRoles = () => apiGet(`${basePath}/deleted`);
export const getRoleById = (id) => apiGet(`${basePath}/${encodeURIComponent(id)}`);
export const getRoleByName = (name) => apiGet(`${basePath}/name/${encodeURIComponent(name)}`);
export const createRole = (payload) => apiPost(basePath, payload);
export const updateRole = (id, payload) => apiPatch(`${basePath}/${encodeURIComponent(id)}`, payload);
export const softDeleteRole = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`);
export const restoreRole = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`);
export const setRoleActive = (id, isActive) => apiPatch(`${basePath}/${encodeURIComponent(id)}/is-active`, { isActive });
