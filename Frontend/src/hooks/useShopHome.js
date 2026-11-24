import { useCallback, useEffect, useState } from 'react';
import * as shopService from '../services/shop.service';

const EMPTY_HOME = {
  categories: [],
  latestProducts: []
};

export default function useShopHome() {
  const [home, setHome] = useState(EMPTY_HOME);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHome = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await shopService.getShopHome();
      const nextHome = {
        categories: Array.isArray(result?.categories)
          ? result.categories
          : [],
        latestProducts: Array.isArray(result?.latestProducts)
          ? result.latestProducts
          : []
      };

      setHome(nextHome);
      return nextHome;
    } catch (requestError) {
      setError(requestError.message || 'No se pudo cargar la página principal.');
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHome().catch(() => {});
  }, [loadHome]);

  return {
    ...home,
    loading,
    error,
    reload: loadHome
  };
}
