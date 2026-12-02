/** Selector sencillo para filtros de distintas páginas. */
export default function FilterSelect({
  label,
  value = '',
  onChange,
  options = [],
  placeholder = 'Todos',
  disabled = false
}) {
  return (
    <label className="shop-form-field">
      <span>{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
