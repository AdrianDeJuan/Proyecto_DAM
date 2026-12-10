import { getPrimaryRole, getUserRoles } from '../../utils/user-roles.js';
import {
  ACCESS_TOKEN_KEY,
  AUTH_USER_KEY
} from '../../services/api.js';

export function readStoredUser() {
  try {
    const value = sessionStorage.getItem(AUTH_USER_KEY);
    if (!value) return null;

    const user = JSON.parse(value);
    const roles = getUserRoles(user);

    return {
      ...user,
      roles,
      role: user.role || getPrimaryRole(roles)
    };
  } catch {
    return null;
  }
}

export function readStoredToken() {
  try {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function clearStoredSession() {
  try {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(AUTH_USER_KEY);
  } catch {
    // La aplicación también limpia su estado en memoria.
  }
}

export function getTokenExpiry(token) {
  try {
    const payloadPart = token.split('.')[1];
    if (!payloadPart) return null;

    const base64 = payloadPart
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(payloadPart.length / 4) * 4, '=');

    const binary = window.atob(base64);
    const bytes = Uint8Array.from(
      binary,
      (character) => character.charCodeAt(0)
    );
    const payload = JSON.parse(new TextDecoder().decode(bytes));

    return Number.isFinite(payload.exp) ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}
