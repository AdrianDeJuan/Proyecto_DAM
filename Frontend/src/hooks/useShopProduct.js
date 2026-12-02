import { useCallback, useEffect, useState } from 'react';
import * as shopService from '../services/shop.service';

function isAbortError(error) {
  return error?.name === 'AbortError' || error?.name === 'CanceledError';
}

export default function useShopProduct(slug) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(Boolean(slug));
  const [error, setError] = useState('');
  const [reloadVersion, setReloadVersion] = useState(0);

  useEffect(() => {
    if (!slug) {
      setProduct(null);
      setError('No se ha indicado qué producto quieres consultar.');
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();

    async function loadProduct() {
      setLoading(true);
      setError('');
      setProduct(null);

      try {
        const result = await shopService.getShopProductBySlug(slug, {
          signal: controller.signal
        });
        setProduct(result || null);
      } catch (requestError) {
        if (!controller.signal.aborted && !isAbortError(requestError)) {
          setError(requestError.message || 'No se pudo cargar el producto.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProduct();
    return () => controller.abort();
  }, [slug, reloadVersion]);

  const reload = useCallback(() => {
    setReloadVersion((current) => current + 1);
  }, []);

  return { product, loading, error, reload };
}
