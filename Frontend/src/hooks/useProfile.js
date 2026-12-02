import { useCallback, useState } from 'react';
import * as profileService from '../services/profile.service.js';
import { useAppContext } from '../context/AppContext.jsx';

export default function useProfile() {
  const {
    currentUser,
    isAuthenticated,
    updateCurrentUserProfile,
    updateCurrentUserRoles
  } = useAppContext();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadProfile = useCallback(async () => {
    if (!isAuthenticated) return null;

    setLoading(true);
    setError('');

    try {
      const profile = await profileService.getMyProfile();
      updateCurrentUserProfile(profile);
      return profile;
    } catch (requestError) {
      setError(requestError.message || 'No se pudo cargar el perfil.');
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, updateCurrentUserProfile]);

  const updateProfile = useCallback(async (profileData) => {
    setLoading(true);
    setError('');

    try {
      const profile = await profileService.updateMyProfile(profileData);
      updateCurrentUserProfile(profile);
      return profile;
    } catch (requestError) {
      setError(requestError.message || 'No se pudo actualizar el perfil.');
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, [updateCurrentUserProfile]);

  const updateAvatar = useCallback(async (url) => {
    setLoading(true);
    setError('');

    try {
      const profile = await profileService.updateMyAvatar(url);
      updateCurrentUserProfile(profile);
      return profile;
    } catch (requestError) {
      setError(requestError.message || 'No se pudo actualizar la imagen de perfil.');
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, [updateCurrentUserProfile]);

  const removeAvatar = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const profile = await profileService.removeMyAvatar();
      updateCurrentUserProfile(profile);
      return profile;
    } catch (requestError) {
      setError(requestError.message || 'No se pudo eliminar la imagen de perfil.');
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, [updateCurrentUserProfile]);

  const enableSeller = useCallback(async (sellerData = {}) => {
    setLoading(true);
    setError('');

    try {
      const result = await profileService.enableSellerProfile(sellerData);
      updateCurrentUserRoles(result);
      return result;
    } catch (requestError) {
      setError(requestError.message || 'No se pudo activar el perfil de vendedor.');
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, [updateCurrentUserRoles]);

  return {
    profile: currentUser?.profile || null,
    loading,
    error,
    loadProfile,
    updateProfile,
    updateAvatar,
    removeAvatar,
    enableSeller
  };
}
