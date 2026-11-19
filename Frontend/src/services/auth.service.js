import { apiPost } from './api';

const basePath = '/auth';

export function login(credentials) {
  return apiPost(
    `${basePath}/login`,
    credentials,
    { skipAuth: true }
  );
}

export function logout(token) {
  return apiPost(
    `${basePath}/logout`,
    undefined,
    { token }
  );
}
