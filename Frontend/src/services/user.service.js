import { apiGet, apiPatch, apiPost } from './api';

const basePath = '/users';

function normalizeUser(user) {
  if (!user) return user;

  const profile = user.profile || {};

  return {
    ...user,
    name: profile.name || '',
    phone: profile.phone || '',
    location: profile.location || null
  };
}

function normalizeUsers(users) {
  return Array.isArray(users) ? users.map(normalizeUser) : [];
}

export const getAllUsers = async () =>
  normalizeUsers(await apiGet(basePath));

export const getDeletedUsers = async () =>
  normalizeUsers(await apiGet(`${basePath}/deleted`));

export const getUserById = async (id) =>
  normalizeUser(await apiGet(`${basePath}/${encodeURIComponent(id)}`));

export const getUserByEmail = async (email) =>
  normalizeUser(await apiGet(`${basePath}/email/${encodeURIComponent(email)}`));

export async function getUserFormOptions() {
  const [roles, locations] = await Promise.all([
    apiGet('/roles'),
    apiGet('/locations')
  ]);

  return {
    roles: (roles || []).filter(
      (item) => item.isActive !== false && !item.deletedAt
    ),
    locations: (locations || []).filter(
      (item) => item.isActive !== false && !item.deletedAt
    )
  };
}

export const createUser = (payload) => apiPost(basePath, payload);

export const updateUser = (id, payload) =>
  apiPatch(`${basePath}/${encodeURIComponent(id)}`, payload);

export const softDeleteUser = (id) =>
  apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`);

export const restoreUser = (id) =>
  apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`);

export const setUserActive = (id, isActive) =>
  apiPatch(
    `${basePath}/${encodeURIComponent(id)}/is-active`,
    { isActive }
  );
