import { apiDelete, apiGet, apiPatch } from './api';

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

