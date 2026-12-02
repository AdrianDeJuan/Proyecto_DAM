import { apiDelete, apiGet, apiPatch, apiPost } from './api';

const basePath = '/profile';

export function getMyProfile() {
  return apiGet(basePath);
}

export function updateMyProfile(profileData) {
  return apiPatch(basePath, profileData);
}

export function updateMyAvatar(url) {
  return apiPatch(`${basePath}/avatar`, { url });
}

export function removeMyAvatar() {
  return apiDelete(`${basePath}/avatar`);
}

export function enableSellerProfile(payload = {}) {
  return apiPost(`${basePath}/seller`, payload);
}
