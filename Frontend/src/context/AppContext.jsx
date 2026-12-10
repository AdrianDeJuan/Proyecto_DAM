import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState
} from 'react';
import { getPrimaryRole, getUserRoles } from '../utils/user-roles.js';
import {
  AUTH_USER_KEY
} from '../services/api.js';
import {
  clearStoredSession,
  readStoredToken,
  readStoredUser
} from './app-context/session.utils.js';
import useAuthActions from './app-context/useAuthActions.js';
import useSessionLifecycle from './app-context/useSessionLifecycle.js';

export const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [accessToken, setAccessToken] = useState(readStoredToken);
  const [currentUser, setCurrentUser] = useState(readStoredUser);
  const [authLoading, setAuthLoading] = useState(true);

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
        sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(updatedUser));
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

  useSessionLifecycle({
    accessToken,
    currentUser,
    clearSession,
    updateCurrentUserProfile,
    setAuthLoading
  });

  const {
    signIn,
    signUp,
    signOut
  } = useAuthActions({
    accessToken,
    clearSession,
    setAccessToken,
    setCurrentUser
  });

  const hasRole = useCallback((roleName) => (
    getUserRoles(currentUser).some((role) => (
      String(role?.name || role).toLowerCase()
        === String(roleName).toLowerCase()
    ))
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
