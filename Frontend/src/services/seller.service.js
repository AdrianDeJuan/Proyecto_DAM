import { apiGet, apiPatch, apiPost } from './api';

const basePath = '/sellers';

export const getAllSellers = () => apiGet(basePath);
export const getDeletedSellers = () => apiGet(`${basePath}/deleted`);
export const getSellerById = (id) => apiGet(`${basePath}/${encodeURIComponent(id)}`);
export const getSellerByUserId = (userId) => apiGet(`${basePath}/user/${encodeURIComponent(userId)}`);

export async function getSellerFormOptions(excludeSellerId) {
  const [users, sellers, deletedSellers] = await Promise.all([
    apiGet('/users'),
    apiGet('/sellers'),
    apiGet('/sellers/deleted')
  ]);
  // Seller.user tiene índice unique incluso cuando el perfil está en papelera.
  // También excluimos esos usuarios para no ofrecer una opción que MongoDB rechazará.
  const assignedUserIds = new Set([
    ...(sellers || []).filter((seller) => String(seller._id) !== String(excludeSellerId || '')) ,
    ...(deletedSellers || [])
  ].map((seller) => String(seller.user?._id || seller.user)));
  return {
    users: (users || []).filter((user) => (
      user.isActive !== false && user.status === 'active' && !user.deletedAt &&
      user.role?.name === 'seller' && user.role?.isActive !== false && !user.role?.deletedAt &&
      !assignedUserIds.has(String(user._id))
    ))
  };
}
export const createSeller = (payload) => apiPost(basePath, payload);
export const updateSeller = (id, payload) => apiPatch(`${basePath}/${encodeURIComponent(id)}`, payload);
export const softDeleteSeller = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`);
export const restoreSeller = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`);
export const setSellerActive = (id, isActive) => apiPatch(`${basePath}/${encodeURIComponent(id)}/is-active`, { isActive });
