import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import * as shopService from '../services/shop.service';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 12;
const DEFAULT_SORT = 'newest';

function readFilters(params) {
  const variantAttributes = {};

  params.forEach((value, key) => {
    if (key.startsWith('attribute_')) {
      variantAttributes[key.slice('attribute_'.length)] = value;
    }
  });

  const requestedPage = Number.parseInt(params.get('page') || '', 10);

  return {
    search: params.get('search') || '',
    category: params.get('category') || '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    sort: params.get('sort') || DEFAULT_SORT,
    page: Number.isInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : DEFAULT_PAGE,
    variantAttributes
  };
}

function isAbortError(error) {
  return error?.name === 'AbortError' || error?.name === 'CanceledError';
}

export default function useShopProducts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const filters = useMemo(
    () => readFilters(new URLSearchParams(queryString)),
    [queryString]
  );

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: DEFAULT_PAGE,
    limit: DEFAULT_LIMIT,
    totalPages: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadVersion, setReloadVersion] = useState(0);

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');

  // Las categorías se obtienen del endpoint Home porque ese endpoint ya
  // devuelve las definiciones necesarias para construir los filtros dinámicos.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      setCategoriesLoading(true);
      setCategoriesError('');

      try {
        const home = await shopService.getShopHome({ signal: controller.signal });
        setCategories(Array.isArray(home?.categories) ? home.categories : []);
      } catch (requestError) {
        if (!controller.signal.aborted && !isAbortError(requestError)) {
          setCategoriesError(
            requestError.message || 'No se pudieron cargar las categorías.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setCategoriesLoading(false);
        }
      }
    }

    loadCategories();
    return () => controller.abort();
  }, []);

  // Cada cambio en la query string solicita el listado correspondiente.
  // AbortController evita que una respuesta antigua sobrescriba la más reciente.
  useEffect(() => {
    const controller = new AbortController();
    const currentFilters = readFilters(new URLSearchParams(queryString));

    async function loadProducts() {
      setLoading(true);
      setError('');

      try {
        const result = await shopService.getShopProducts({
          ...currentFilters,
          limit: DEFAULT_LIMIT
        }, { signal: controller.signal });

        setProducts(result.data);
        setPagination(result.pagination);
      } catch (requestError) {
        if (!controller.signal.aborted && !isAbortError(requestError)) {
          setError(requestError.message || 'No se pudieron cargar los productos.');
          setProducts([]);
          setPagination({
            total: 0,
            page: currentFilters.page,
            limit: DEFAULT_LIMIT,
            totalPages: 0
          });
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProducts();
    return () => controller.abort();
  }, [queryString, reloadVersion]);

  const updateFilter = useCallback((key, value) => {
    const normalizedValue = value === null || value === undefined
      ? ''
      : String(value).trim();
    const currentValue = searchParams.get(key) || '';

    if (currentValue === normalizedValue) return;

    const nextParams = new URLSearchParams(searchParams);

    if (normalizedValue) {
      nextParams.set(key, normalizedValue);
    } else {
      nextParams.delete(key);
    }

    if (key !== 'page') {
      nextParams.set('page', String(DEFAULT_PAGE));
    }

    // Al cambiar de categoría, los atributos de la categoría anterior dejan
    // de tener sentido y se eliminan de la URL.
    if (key === 'category') {
      [...nextParams.keys()]
        .filter((param) => param.startsWith('attribute_'))
        .forEach((param) => nextParams.delete(param));
    }

    setSearchParams(nextParams, {
      replace: key === 'search'
    });
  }, [searchParams, setSearchParams]);

  const updateAttribute = useCallback((key, value) => {
    updateFilter(`attribute_${key}`, value);
  }, [updateFilter]);

  const goToPage = useCallback((page) => {
    updateFilter('page', Math.max(DEFAULT_PAGE, Number(page) || DEFAULT_PAGE));
  }, [updateFilter]);

  const clearFilters = useCallback(() => {
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const reload = useCallback(() => {
    setReloadVersion((current) => current + 1);
  }, []);

  const selectedCategory = categories.find(
    (category) => category.slug === filters.category
  ) || null;

  return {
    products,
    categories,
    selectedCategory,
    filters,
    pagination,
    loading,
    error,
    categoriesLoading,
    categoriesError,
    updateFilter,
    updateAttribute,
    goToPage,
    clearFilters,
    reload
  };
}
