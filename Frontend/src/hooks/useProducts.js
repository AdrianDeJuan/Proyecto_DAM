import { useCallback, useState } from 'react';
import * as productService from '../services/product.service';

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [deletedProducts, setDeletedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  // Las opciones se cargan al entrar en Crear producto. Empieza en true para no
  // mostrar el aviso de listas vacías antes de que termine la primera consulta.
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await productService.getAllProducts();
      setProducts(data);
      return data;
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los productos.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await productService.getProductsForAdmin();
      setProducts(data.products || []);
      setDeletedProducts(data.deletedProducts || []);
      if (
        data.warnings?.length
      ) {
        setError(`Los productos se han cargado, pero hay servicios auxiliares que no responden: ${data.warnings.join(' | ')}`);
      }
      return data;
    } catch (err) {
      setError(err.message || 'No se pudo cargar el dashboard de productos.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFormOptions = useCallback(async () => {
    setOptionsLoading(true);
    setError('');
    try {
      const data = await productService.getFormOptions();
      setCategories(data.categories);
      setSellers(data.sellers);
      setLocations(data.locations);
      return data;
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las opciones del formulario.');
      throw err;
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  const loadProduct = useCallback(async (id) => {
    setLoading(true);
    setError('');
    try {
      return await productService.getProductById(id);
    } catch (err) {
      setError(err.message || 'No se pudo cargar el producto.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const createProduct = useCallback(async (data) => {
    const created = await productService.createProductBundle(data);
    setProducts((current) => [created,
      ...current.filter((item) => item._id !== created._id)]);
    return created;
  }, []);

  const updateProduct = useCallback(async (id, data) => {
    const updated = await productService.updateProductBundle(id, data);
    setProducts((current) => current.map((item) => (item._id === id ? updated : item)));
    return updated;
  }, []);

  const softDeleteProduct = useCallback(async (id) => {
    const current = products.find((item) => item._id === id);
    const response = await productService.softDeleteProduct(id);
    const deleted = {
      ...(current || {}),
      ...response,
      deletedAt: response?.deletedAt || new Date().toISOString()
    };
    setProducts((items) => items.filter((item) => item._id !== id));
    setDeletedProducts((items) => [deleted,
      ...items.filter((item) => item._id !== id)]);
    return deleted;
  }, [products]);

  const restoreDeletedProduct = useCallback(async (id) => {
    const current = deletedProducts.find((item) => item._id === id);
    const response = await productService.restoreDeletedProduct(id);
    const restored = {
      ...(current || {}),
      ...response,
      deletedAt: null
    };
    setDeletedProducts((items) => items.filter((item) => item._id !== id));
    setProducts((items) => [restored,
      ...items.filter((item) => item._id !== id)]);
    return restored;
  }, [deletedProducts]);

  const setProductActive = useCallback(async (id, isActive) => {
    const updated = await productService.updateProductIsActive(id, isActive);
    setProducts((items) => items.map((item) => (item._id === id ? {
      ...item,
      ...updated
    } : item)));
    return updated;
  }, []);

  const setProductStatus = useCallback(async (id, status) => {
    const updated = await productService.changeProductStatus(id, status);
    setProducts((items) => items.map((item) => (item._id === id ? {
      ...item,
      ...updated
    } : item)));
    return updated;
  }, []);

  return {
    products,
    deletedProducts,
    categories,
    sellers,
    locations,
    loading,
    optionsLoading,
    error,
    loadProducts,
    loadDashboard,
    loadFormOptions,
    loadProduct,
    createProduct,
    updateProduct,
    softDeleteProduct,
    restoreDeletedProduct,
    updateProductIsActive: setProductActive,
    changeProductStatus: setProductStatus
  };
}
