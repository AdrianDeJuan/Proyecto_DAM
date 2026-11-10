import { apiGet, apiPatch, apiPost } from './api';

const basePath = '/users';

export const getAllUsers = () => apiGet(basePath);
export const getDeletedUsers = () => apiGet(`${basePath}/deleted`);
export const getUserById = (id) => apiGet(`${basePath}/${encodeURIComponent(id)}`);
export const getUserByEmail = (email) => apiGet(`${basePath}/email/${encodeURIComponent(email)}`);

export async function getUserFormOptions() {
  const [roles, locations] = await Promise.all([apiGet('/roles'),
  apiGet('/locations')]);
  return {
    roles: (roles || []).filter((item) => item.isActive !== false && !item.deletedAt),
    locations: (locations || []).filter((item) => item.isActive !== false && !item.deletedAt)
  };
}
export const createUser = (payload) => apiPost(basePath, payload);
export const updateUser = (id, payload) => apiPatch(`${basePath}/${encodeURIComponent(id)}`, payload);
export const softDeleteUser = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`);
export const restoreUser = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`);
export const setUserActive = (id, isActive) => apiPatch(`${basePath}/${encodeURIComponent(id)}/is-active`, { isActive });
