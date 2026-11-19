import { useCallback, useState } from 'react';
import * as profileService from '../services/profile.service.js';
import { useAppContext } from '../context/AppContext.jsx';

export default function useProfile() {
  const {
    currentUser,
    isAuthenticated,
    updateCurrentUserProfile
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

  return {
    profile: currentUser?.profile || null,
    loading,
    error,
    loadProfile,
    updateProfile
  };
}
