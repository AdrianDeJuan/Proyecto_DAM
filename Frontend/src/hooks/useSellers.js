import { useCallback, useState } from 'react';
import * as entityService from '../services/seller.service';

export function useSellers() {
  const [items, setItems] = useState([]);
  const [deletedItems, setDeletedItems] = useState([]);
  const [options, setOptions] = useState({});
  const [loading, setLoading] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [activeResult, deletedResult] = await Promise.allSettled([
        entityService.getAllSellers(),
        entityService.getDeletedSellers()
      ]);
      if (activeResult.status === 'rejected') throw activeResult.reason;

      const active = Array.isArray(activeResult.value) ? activeResult.value : [];
      const deleted = deletedResult.status === 'fulfilled' && Array.isArray(deletedResult.value)
        ? deletedResult.value
        : [];
      setItems(active);
      setDeletedItems(deleted);

      // Si el backend en ejecución aún no tiene GET /deleted, mostramos de
      // todas formas los documentos del getAll y avisamos solo por la papelera.
      if (
        deletedResult.status === 'rejected'
      ) {
        setError(
          `Se cargaron las vendedores, pero no se pudo cargar la papelera: ${deletedResult.reason?.message || 'endpoint no disponible'}`
        );
      }
      return {
        items: active,
        deletedItems: deleted
      };
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los registros.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await entityService.getAllSellers();
      setItems(data || []);
      return data || [];
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los registros.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSeller = useCallback(async (id) => {
    setLoading(true);
    setError('');
    try {
      return await entityService.getSellerById(id);
    } catch (err) {
      setError(err.message || 'No se pudo cargar el registro.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFormOptions = useCallback(async (excludeId) => {
    setOptionsLoading(true);
    setError('');
    try {
      const data = await entityService.getSellerFormOptions(excludeId);
      setOptions(data || {});
      return data || {};
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las relaciones.');
      throw err;
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  const create = useCallback(async (payload) => {
    const created = await entityService.createSeller(payload);
    setItems((current) => [created,
      ...current.filter((item) => item._id !== created?._id)]);
    return created;
  }, []);

  const update = useCallback(async (id, payload) => {
    const updated = await entityService.updateSeller(id, payload);
    setItems((current) => current.map((item) => item._id === id ? {
      ...item,
      ...updated
    } : item));
    return updated;
  }, []);

  const softDelete = useCallback(async (id) => {
    const current = items.find((item) => item._id === id);
    const deleted = await entityService.softDeleteSeller(id);
    const record = {
      ...(current || {}),
      ...(deleted || {}),
      deletedAt: deleted?.deletedAt || new Date().toISOString()
    };
    setItems((list) => list.filter((item) => item._id !== id));
    setDeletedItems((list) => [record,
      ...list.filter((item) => item._id !== id)]);
    return record;
  }, [items]);

  const restore = useCallback(async (id) => {
    const current = deletedItems.find((item) => item._id === id);
    const restored = await entityService.restoreSeller(id);
    const record = {
      ...(current || {}),
      ...(restored || {}),
      deletedAt: null
    };
    setDeletedItems((list) => list.filter((item) => item._id !== id));
    setItems((list) => [record,
      ...list.filter((item) => item._id !== id)]);
    return record;
  }, [deletedItems]);

  const setActive = useCallback(async (id, isActive) => {
    const updated = await entityService.setSellerActive(id, isActive);
    setItems((list) => list.map((item) => item._id === id ? {
      ...item,
      ...updated
    } : item));
    return updated;
  }, []);

  return {
    items,
    deletedItems,
    options,
    loading,
    optionsLoading,
    error,
    loadDashboard,
    loadAll,
    loadSeller,
    loadFormOptions,
    create,
    update,
    softDelete,
    restore,
    setActive
  };
}
