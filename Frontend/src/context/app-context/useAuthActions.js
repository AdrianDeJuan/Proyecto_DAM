import { useCallback } from 'react';
import * as authService from '../../services/auth.service.js';
import {
  clearStoredSession,
  getTokenExpiry,
  readStoredToken
} from './session.utils.js';
import {
  ACCESS_TOKEN_KEY,
  AUTH_USER_KEY
} from '../../services/api.js';

/**
 * Groups the operations that create and close an authenticated session.
 * It is used only by AppContext; the public API remains in useAppContext().
 */
export default function useAuthActions({
  accessToken,
  clearSession,
  setAccessToken,
  setCurrentUser
}) {
  const establishSession = useCallback(async (result) => {
    const token = result?.accessToken;
    const user = result?.user;
    const expiresAt = token ? getTokenExpiry(token) : null;

    if (!token || !user || !expiresAt || expiresAt <= Date.now()) {
      throw new Error('El servidor no ha devuelto una sesión válida.');
    }

    try {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
      sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    } catch {
      clearStoredSession();

      try {
        await authService.logout(token);
      } catch {
        // No se conserva una sesión que no se pudo guardar.
      }

      throw new Error('No se pudo guardar la sesión en este navegador.');
    }

    setAccessToken(token);
    setCurrentUser(user);

    return user;
  }, [setAccessToken, setCurrentUser]);

  const signIn = useCallback(async (credentials) => {
    const result = await authService.login(credentials);
    return establishSession(result);
  }, [establishSession]);

  const signUp = useCallback(async (registrationData) => {
    const result = await authService.register(registrationData);
    return establishSession(result);
  }, [establishSession]);

  const signOut = useCallback(async () => {
    const token = accessToken || readStoredToken();
    let logoutError = null;

    try {
      if (token) {
        await authService.logout(token);
      }
    } catch (error) {
      logoutError = error;
    } finally {
      clearSession();
    }

    return {
      revoked: !logoutError,
      error: logoutError
    };
  }, [accessToken, clearSession]);

  return {
    signIn,
    signUp,
    signOut
  };
}
