import { useCallback, useState } from 'react';
import * as entityService from '../services/category.service';

export function useCategories() {
  const [items, setItems] = useState([]);
  const [deletedItems, setDeletedItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [activeResult, deletedResult] = await Promise.allSettled([
        entityService.getAllCategories(),
        entityService.getDeletedCategories()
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
          `Se cargaron las categorías, pero no se pudo cargar la papelera: ${deletedResult.reason?.message || 'endpoint no disponible'}`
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
      const data = await entityService.getAllCategories();
      setItems(data || []);
      return data || [];
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los registros.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCategory = useCallback(async (id) => {
    setLoading(true);
    setError('');
    try {
      return await entityService.getCategoryById(id);
    } catch (err) {
      setError(err.message || 'No se pudo cargar el registro.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const create = useCallback(async (payload) => {
    const created = await entityService.createCategory(payload);
    setItems((current) => [created,
      ...current.filter((item) => item._id !== created?._id)]);
    return created;
  }, []);

  const update = useCallback(async (id, payload) => {
    const updated = await entityService.updateCategory(id, payload);
    setItems((current) => current.map((item) => item._id === id ? {
      ...item,
      ...updated
    } : item));
    return updated;
  }, []);

  const softDelete = useCallback(async (id) => {
    const current = items.find((item) => item._id === id);
    const deleted = await entityService.softDeleteCategory(id);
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
    const restored = await entityService.restoreCategory(id);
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
    const updated = await entityService.setCategoryActive(id, isActive);
    setItems((list) => list.map((item) => item._id === id ? {
      ...item,
      ...updated
    } : item));
    return updated;
  }, []);

  return {
    items,
    deletedItems,
    loading,
    error,
    loadDashboard,
    loadAll,
    loadCategory,
    create,
    update,
    softDelete,
    restore,
    setActive
  };
}
