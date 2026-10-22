import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { productsApi } from '../services/api';

export const ProductsContext = createContext(null);

const SOFT_DELETED_STORAGE_KEY = 'second-hand-store.admin.soft-deleted-products.v1';

export const DEFAULT_FILTERS = {
  search: '',
  category: '',
  status: '',
  seller: '',
  minPrice: '',
  maxPrice: '',
  sortBy: 'createdAt',
  order: 'desc'
};

const DEFAULT_PAGINATION = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false
};

function readSoftDeletedProducts() {
  try {
    const stored = localStorage.getItem(SOFT_DELETED_STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item?._id && item?.deletedAt) : [];
  } catch {
    return [];
  }
}

function writeSoftDeletedProducts(products) {
  try {
    localStorage.setItem(SOFT_DELETED_STORAGE_KEY, JSON.stringify(products));
  } catch {
    // La aplicación sigue funcionando si el navegador bloquea el almacenamiento local.
  }
}

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [softDeletedProducts, setSoftDeletedProducts] = useState(readSoftDeletedProducts);
  const [pagination, setPagination] = useState(DEFAULT_PAGINATION);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latestRequestId = useRef(0);

  const saveSoftDeletedProducts = useCallback((nextProducts) => {
    setSoftDeletedProducts(nextProducts);
    writeSoftDeletedProducts(nextProducts);
  }, []);

  const fetchProducts = useCallback(async (
    nextFilters = DEFAULT_FILTERS,
    page = 1,
    limit = DEFAULT_PAGINATION.limit
  ) => {
    const requestId = ++latestRequestId.current;
    setLoading(true);
    setError('');

    try {
      const result = await productsApi.list({
        ...nextFilters,
        page,
        limit
      });
      // If two requests overlap, only the most recent one may update the shared list.
      if (requestId === latestRequestId.current) {
        setProducts(result.items);
        setPagination(result.pagination);
      }
      return result;
    } catch (err) {
      if (requestId === latestRequestId.current) {
        setError(err.message || 'No se pudieron cargar los productos.');
      }
      throw err;
    } finally {
      if (requestId === latestRequestId.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchProducts(DEFAULT_FILTERS, 1).catch(() => {});
  }, [fetchProducts]);

  const applyFilters = useCallback((nextFilters) => {
    setFilters(nextFilters);
    return fetchProducts(nextFilters, 1);
  }, [fetchProducts]);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    return fetchProducts(DEFAULT_FILTERS, 1);
  }, [fetchProducts]);

  const changePage = useCallback((page) => fetchProducts(filters, page), [fetchProducts, filters]);

  const createProduct = useCallback(async (data) => {
    const created = await productsApi.create(data);
    setProducts((current) => [created, ...current].slice(0, DEFAULT_PAGINATION.limit));
    setPagination((current) => ({ ...current, total: current.total + 1 }));
    return created;
  }, []);

  const updateProduct = useCallback(async (id, data) => {
    const updated = await productsApi.update(id, data);
    setProducts((current) => current.map((item) => (item._id === id ? updated : item)));
    return updated;
  }, []);

  const softDeleteProduct = useCallback(async (id) => {
    const currentProduct = products.find((item) => item._id === id)
      || softDeletedProducts.find((item) => item._id === id);
    const responseProduct = await productsApi.softDelete(id);
    const deletedProduct = {
      ...(currentProduct || {}),
      ...responseProduct,
      deletedAt: responseProduct?.deletedAt || new Date().toISOString()
    };

    const nextDeleted = [
      deletedProduct,
      ...softDeletedProducts.filter((item) => item._id !== id)
    ];
    saveSoftDeletedProducts(nextDeleted);
    setProducts((current) => current.filter((item) => item._id !== id));
    setPagination((current) => ({ ...current, total: Math.max(0, current.total - 1) }));

    return deletedProduct;
  }, [products, softDeletedProducts, saveSoftDeletedProducts]);

  const restoreDeletedProduct = useCallback(async (id) => {
    const restoredProduct = await productsApi.restoreDelete(id);
    saveSoftDeletedProducts(softDeletedProducts.filter((item) => item._id !== id));
    const currentLimit = pagination?.limit || DEFAULT_PAGINATION.limit;

    // Reload without filters so the restored product can appear in the shared list.
    try {
      await fetchProducts(DEFAULT_FILTERS, 1, currentLimit);
    } catch {
      // The restore already succeeded in the backend; keep the returned product visible.
    }
    setProducts((current) => {
      const withoutRestored = current.filter((item) => item._id !== id);
      return [restoredProduct, ...withoutRestored].slice(0, currentLimit);
    });

    return restoredProduct;
  }, [softDeletedProducts, saveSoftDeletedProducts, fetchProducts, pagination]);

  const updateProductIsActive = useCallback(async (id, isActive) => {
    const updated = await productsApi.setIsActive(id, isActive);
    setProducts((current) => current.map((item) => (item._id === id ? updated : item)));
    return updated;
  }, []);

  const changeProductStatus = useCallback(async (id, status) => {
    const updated = await productsApi.changeStatus(id, status);
    setProducts((current) => current.map((item) => (item._id === id ? updated : item)));
    return updated;
  }, []);

  const value = {
    products,
    softDeletedProducts,
    pagination,
    filters,
    loading,
    error,
    fetchProducts,
    applyFilters,
    resetFilters,
    changePage,
    createProduct,
    updateProduct,
    removeProduct: softDeleteProduct,
    softDeleteProduct,
    restoreDeletedProduct,
    updateProductIsActive,
    changeProductStatus
  };

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>;
}
