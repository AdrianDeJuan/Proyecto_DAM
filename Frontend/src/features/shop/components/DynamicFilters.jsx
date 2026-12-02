import FilterSelect from '../../../components/FilterSelect.jsx';

/**
 * Genera los filtros de variantes según variantAttributes de la categoría.
 * Solo muestra atributos definidos por la categoría seleccionada.
 */
export default function DynamicFilters({
  definitions = [],
  values = {},
  onChange
}) {
  if (!definitions.length) return null;

  return (
    <div className="shop-dynamic-filters">
      <div className="shop-filter-section-heading">
        <h3>Características</h3>
        <p>Los filtros disponibles dependen de la categoría.</p>
      </div>

      {definitions.map((definition) => {
        const value = values[definition.key] ?? '';

        if (definition.type === 'select') {
          return (
            <FilterSelect
              key={definition.key}
              label={definition.label}
              value={value}
              placeholder={`Cualquier ${definition.label.toLowerCase()}`}
              options={(definition.options || []).map((option) => ({
                value: option,
                label: option
              }))}
              onChange={(nextValue) => onChange(definition.key, nextValue)}
            />
          );
        }

        if (definition.type === 'boolean') {
          return (
            <FilterSelect
              key={definition.key}
              label={definition.label}
              value={value}
              placeholder="Cualquiera"
              options={[
                { value: 'true', label: 'Sí' },
                { value: 'false', label: 'No' }
              ]}
              onChange={(nextValue) => onChange(definition.key, nextValue)}
            />
          );
        }

        return (
          <label className="shop-form-field" key={definition.key}>
            <span>{definition.label}</span>
            <input
              type={definition.type === 'number' ? 'number' : 'text'}
              value={value}
              placeholder={`Filtrar por ${definition.label.toLowerCase()}`}
              onChange={(event) => onChange(definition.key, event.target.value)}
            />
          </label>
        );
      })}
    </div>
  );
}
