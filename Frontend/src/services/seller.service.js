import { apiGet, apiPatch, apiPost } from './api';

const basePath = '/sellers';

function normalizeSeller(seller) {
  if (!seller) return seller;

  const userProfile = seller.user?.profile || {};

  return {
    ...seller,
    user: seller.user ? {
      ...seller.user,
      name: userProfile.name || '',
      phone: userProfile.phone || '',
      location: userProfile.location || null
    } : seller.user
  };
}

function normalizeSellers(sellers) {
  return Array.isArray(sellers) ? sellers.map(normalizeSeller) : [];
}

export const getAllSellers = async () =>
  normalizeSellers(await apiGet(basePath));

export const getDeletedSellers = async () =>
  normalizeSellers(await apiGet(`${basePath}/deleted`));

export const getSellerById = async (id) =>
  normalizeSeller(await apiGet(`${basePath}/${encodeURIComponent(id)}`));

export const getSellerByUserId = async (userId) =>
  normalizeSeller(
    await apiGet(`${basePath}/user/${encodeURIComponent(userId)}`)
  );

export async function getSellerFormOptions(excludeSellerId) {
  const [users, sellers, deletedSellers] = await Promise.all([
    apiGet('/users'),
    apiGet('/sellers'),
    apiGet('/sellers/deleted')
  ]);

  const assignedUserIds = new Set([
    ...(sellers || []).filter(
      (seller) => String(seller._id) !== String(excludeSellerId || '')
    ),
    ...(deletedSellers || [])
  ].map((seller) => String(seller.user?._id || seller.user)));

  return {
    users: (users || []).filter((user) => {
      const roles = Array.isArray(user.roles) ? user.roles : [];
      const isBuyer = roles.some((role) => (
        role?.name === 'buyer' && role.isActive !== false && !role.deletedAt
      ));
      const isAdmin = roles.some((role) => role?.name === 'admin');

      return user.isActive !== false &&
        user.status === 'active' &&
        !user.deletedAt &&
        isBuyer &&
        !isAdmin &&
        !assignedUserIds.has(String(user._id));
    }).map((user) => {
      const profile = user.profile || {};

      return {
        ...user,
        name: profile.name || '',
        phone: profile.phone || '',
        location: profile.location || null
      };
    })
  };
}

export const createSeller = (payload) => apiPost(basePath, payload);

export const updateSeller = (id, payload) =>
  apiPatch(`${basePath}/${encodeURIComponent(id)}`, payload);

export const softDeleteSeller = (id) =>
  apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`);

export const restoreSeller = (id) =>
  apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`);

export const setSellerActive = (id, isActive) =>
  apiPatch(
    `${basePath}/${encodeURIComponent(id)}/is-active`,
    { isActive }
  );
