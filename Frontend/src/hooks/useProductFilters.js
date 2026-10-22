import { useEffect, useState } from 'react';
import { DEFAULT_FILTERS } from '../context/ProductsContext';

export function useProductFilters(values = DEFAULT_FILTERS) {
  const [form, setForm] = useState({ ...DEFAULT_FILTERS, ...values });

  useEffect(() => {
    setForm({ ...DEFAULT_FILTERS, ...values });
  }, [values]);

  function change(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function reset() {
    setForm(DEFAULT_FILTERS);
    return DEFAULT_FILTERS;
  }

  return { form, change, reset };
}
