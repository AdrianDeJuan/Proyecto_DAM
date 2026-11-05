import { apiGet, apiPatch, apiPost } from './api';

const basePath = '/locations';

export const getAllLocations = () => apiGet(basePath);
export const getDeletedLocations = () => apiGet(`${basePath}/deleted`);
export const getLocationById = (id) => apiGet(`${basePath}/${encodeURIComponent(id)}`);

export const createLocation = (payload) => apiPost(basePath, payload);
export const updateLocation = (id, payload) => apiPatch(`${basePath}/${encodeURIComponent(id)}`, payload);
export const softDeleteLocation = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`);
export const restoreLocation = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`);
export const setLocationActive = (id, isActive) => apiPatch(`${basePath}/${encodeURIComponent(id)}/is-active`, { isActive });
