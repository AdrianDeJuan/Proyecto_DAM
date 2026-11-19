export default function DynamicAttributesFields({
  definitions = [],
  values = {},
  onChange,
  errors = {},
  emptyMessage = 'Esta categoría no tiene atributos adicionales configurados.'
}) {
  if (!definitions.length) {
    return <p className="form-section-description">{emptyMessage}</p>;
  }

  function update(definition, rawValue) {
    let value = rawValue;
    if (definition.type === 'number') {
      value = rawValue === '' ? '' : Number(rawValue);
    }
    onChange(definition.key, value);
  }

  return (
    <div className="form-grid dynamic-attributes-grid">
      {definitions.map((definition) => {
        const value = values[definition.key];
        const label = `${definition.label}${definition.required ? ' *' : ''}`;

        if (definition.type === 'boolean') {
          return (
            <label className="checkbox-field" key={definition.key}>
              <span>{definition.label}</span>
              <input
                type="checkbox"
                checked={Boolean(value)}
                onChange={(event) => update(definition, event.target.checked)} />
              {errors[definition.key] && <small className="field-error">{errors[definition.key]}</small>}
            </label>
          );
        }

        return (
          <label key={definition.key}>
            <span>{label}</span>
            {definition.type === 'select' ? (
              <select
                value={value ?? ''}
                required={definition.required === true}
                onChange={(event) => update(definition, event.target.value)}>
                <option value="">Selecciona una opción</option>
                {(definition.options || []).map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            ) : definition.type === 'textarea' ? (
              <textarea
                value={value ?? ''}
                required={definition.required === true}
                rows="3"
                onChange={(event) => update(definition, event.target.value)} />
            ) : (
              <input
                type={definition.type === 'number' ? 'number' : 'text'}
                value={value ?? ''}
                required={definition.required === true}
                step={definition.type === 'number' ? 'any' : undefined}
                onChange={(event) => update(definition, event.target.value)} />
            )}
            {errors[definition.key] && <small className="field-error">{errors[definition.key]}</small>}
          </label>
        );
      })}
    </div>
  );
}
