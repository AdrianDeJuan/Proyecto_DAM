import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';
import * as authService from '../services/auth.service.js';
import * as profileService from '../services/profile.service.js';
import { getPrimaryRole, getUserRoles } from '../utils/user-roles.js';
import {
  ACCESS_TOKEN_KEY,
  AUTH_SESSION_EXPIRED_EVENT,
  AUTH_USER_KEY
} from '../services/api.js';

export const AppContext = createContext(null);

function readStoredUser() {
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

function readStoredToken() {
  try {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

function clearStoredSession() {
  try {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(AUTH_USER_KEY);
  } catch {
    // La aplicación también limpia su estado en memoria.
  }
}

function getTokenExpiry(token) {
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

export function AppProvider({ children }) {
  const [accessToken, setAccessToken] = useState(readStoredToken);
  const [currentUser, setCurrentUser] = useState(readStoredUser);
  const [authLoading, setAuthLoading] = useState(true);
  const hasCurrentUser = Boolean(currentUser?.id && getUserRoles(currentUser).length);
  const hasStoredUser = Boolean(currentUser);

  const clearSession = useCallback(() => {
    clearStoredSession();
    setAccessToken(null);
    setCurrentUser(null);
  }, []);

  const updateCurrentUserProfile = useCallback((profile) => {
    setCurrentUser((previousUser) => {
      if (!previousUser) return previousUser;

      const updatedUser = {
        ...previousUser,
        profile
      };

      try {
        sessionStorage.setItem(
          AUTH_USER_KEY,
          JSON.stringify(updatedUser)
        );
      } catch {
        // La sesión sigue activa en memoria aunque falle el almacenamiento.
      }

      return updatedUser;
    });
  }, []);

  const updateCurrentUserRoles = useCallback((roleData) => {
    setCurrentUser((previousUser) => {
      if (!previousUser) return previousUser;

      const roles = Array.isArray(roleData?.roles)
        ? roleData.roles
        : getUserRoles(previousUser);
      const updatedUser = {
        ...previousUser,
        roles,
        role: roleData?.role || getPrimaryRole(roles),
        ...(Array.isArray(roleData?.permissions)
          ? { permissions: roleData.permissions }
          : {})
      };

      try {
        sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(updatedUser));
      } catch {
        // La sesión sigue activa en memoria aunque falle el almacenamiento.
      }

      return updatedUser;
    });
  }, []);

  useEffect(() => {
    let isMounted = true;

    const handleSessionExpired = () => clearSession();

    window.addEventListener(
      AUTH_SESSION_EXPIRED_EVENT,
      handleSessionExpired
    );

    if (!accessToken || !hasCurrentUser) {
      if (accessToken || hasStoredUser) {
        clearSession();
      }
      setAuthLoading(false);

      return () => {
        isMounted = false;
        window.removeEventListener(
          AUTH_SESSION_EXPIRED_EVENT,
          handleSessionExpired
        );
      };
    }

    const expiresAt = getTokenExpiry(accessToken);

    if (!expiresAt || expiresAt <= Date.now()) {
      clearSession();
      setAuthLoading(false);

      return () => {
        isMounted = false;
        window.removeEventListener(
          AUTH_SESSION_EXPIRED_EVENT,
          handleSessionExpired
        );
      };
    }

    // Cierre local en el instante exp del JWT. El backend, además,
    // vuelve a verificar exp y la revocación en cada petición protegida.
    const expiryTimer = window.setTimeout(
      clearSession,
      Math.max(0, expiresAt - Date.now())
    );

    const checkExpiry = () => {
      if (Date.now() >= expiresAt) {
        clearSession();
      }
    };

    window.addEventListener('focus', checkExpiry);

    // Una petición protegida valida la sesión en el servidor y obtiene
    // el perfil actual desde su colección, sin mezclarlo con auth.service.
    profileService.getMyProfile()
      .then((profile) => {
        if (isMounted) {
          updateCurrentUserProfile(profile);
        }
      })
      .catch((error) => {
        if (isMounted && error?.status === 401) {
          clearSession();
        }
      })
      .finally(() => {
        if (isMounted) {
          setAuthLoading(false);
        }
      });

    return () => {
      isMounted = false;
      window.clearTimeout(expiryTimer);
      window.removeEventListener('focus', checkExpiry);
      window.removeEventListener(
        AUTH_SESSION_EXPIRED_EVENT,
        handleSessionExpired
      );
    };
  }, [
    accessToken,
    hasCurrentUser,
    hasStoredUser,
    clearSession,
    updateCurrentUserProfile
  ]);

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
  }, []);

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

  const hasRole = useCallback((roleName) => (
    getUserRoles(currentUser).some((role) => String(role?.name || role).toLowerCase() === String(roleName).toLowerCase())
  ), [currentUser]);

  const value = useMemo(() => ({
    currentUser,
    accessToken,
    authLoading,
    isAuthenticated: Boolean(accessToken && currentUser),
    hasRole,
    login: signIn,
    register: signUp,
    logout: signOut,
    updateCurrentUserProfile,
    updateCurrentUserRoles
  }), [
    currentUser,
    accessToken,
    authLoading,
    hasRole,
    signIn,
    signUp,
    signOut,
    updateCurrentUserProfile,
    updateCurrentUserRoles
  ]);

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error('useAppContext debe usarse dentro de <AppProvider>.');
  }

  return context;
}
