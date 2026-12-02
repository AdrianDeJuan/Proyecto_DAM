import { useEffect, useState } from 'react';

/**
 * Input de búsqueda reutilizable. Notifica el cambio después de un pequeño
 * tiempo de espera para no consultar la API por cada tecla pulsada.
 */
export default function SearchInput({
  value = '',
  onChange,
  placeholder = 'Buscar...',
  delay = 400,
  label = 'Buscar'
}) {
  const [searchTerm, setSearchTerm] = useState(value);

  useEffect(() => {
    setSearchTerm(value);
  }, [value]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      onChange(searchTerm.trim());
    }, delay);

    return () => window.clearTimeout(timeoutId);
  }, [searchTerm, delay, onChange]);

  return (
    <label className="shop-form-field">
      <span>{label}</span>
      <span className="shop-search-input-wrap">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 5 5" />
        </svg>
        <input
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder={placeholder}
        />
      </span>
    </label>
  );
}
