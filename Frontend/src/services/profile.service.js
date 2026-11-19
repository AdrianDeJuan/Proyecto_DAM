import { apiGet, apiPatch } from './api';

const basePath = '/profile';

export function getMyProfile() {
  return apiGet(basePath);
}

export function updateMyProfile(profileData) {
  return apiPatch(basePath, profileData);
}
