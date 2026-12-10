import { useEffect } from 'react';
import * as profileService from '../../services/profile.service.js';
import { getUserRoles } from '../../utils/user-roles.js';
import { AUTH_SESSION_EXPIRED_EVENT } from '../../services/api.js';
import { getTokenExpiry } from './session.utils.js';

/**
 * Keeps the current session synchronized with the JWT expiration and backend.
 * This hook is private to AppContext and is intentionally kept inside context/.
 */
export default function useSessionLifecycle({
  accessToken,
  currentUser,
  clearSession,
  updateCurrentUserProfile,
  setAuthLoading
}) {
  const hasCurrentUser = Boolean(
    currentUser?.id && getUserRoles(currentUser).length
  );
  const hasStoredUser = Boolean(currentUser);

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

    // Close the local session when the JWT expires. The backend also checks
    // expiration and revocation on every protected request.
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

    // Obtain the current profile independently from the authentication data.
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
    updateCurrentUserProfile,
    setAuthLoading
  ]);
}
