function sameValue(left, right) {
  return String(left ?? '') === String(right ?? '');
}

export default function VariantSelector({
  variants = [],
  definitions = [],
  selectedVariant,
  onSelect
}) {
  if (!variants.length) return null;

  const availableDefinitions = definitions.filter((definition) => (
    variants.some((variant) => (
      Object.prototype.hasOwnProperty.call(variant.attributes || {}, definition.key)
    ))
  ));

  if (!availableDefinitions.length) {
    return (
      <label className="shop-form-field">
        <span>Opción disponible</span>
        <select
          value={selectedVariant?._id || ''}
          onChange={(event) => {
            const variant = variants.find((item) => item._id === event.target.value);
            if (variant) onSelect(variant);
          }}
        >
          {variants.map((variant) => (
            <option key={variant._id} value={variant._id}>
              {variant.sku} · {Number(variant.price).toFixed(2)} € · {variant.stock} uds.
            </option>
          ))}
        </select>
      </label>
    );
  }

  const selectedAttributes = selectedVariant?.attributes || {};

  function getOptions(definition) {
    const compatibleVariants = variants.filter((variant) => (
      availableDefinitions.every((otherDefinition) => (
        otherDefinition.key === definition.key ||
        sameValue(
          variant.attributes?.[otherDefinition.key],
          selectedAttributes[otherDefinition.key]
        )
      ))
    ));

    return [...new Set(compatibleVariants
      .map((variant) => variant.attributes?.[definition.key])
      .filter((value) => value !== undefined && value !== null))];
  }

  function handleChange(definition, value) {
    const compatibleVariants = variants.filter((variant) => (
      sameValue(variant.attributes?.[definition.key], value) &&
      availableDefinitions.every((otherDefinition) => (
        otherDefinition.key === definition.key ||
        sameValue(
          variant.attributes?.[otherDefinition.key],
          selectedAttributes[otherDefinition.key]
        )
      ))
    ));

    // Si la combinación actual no existe, selecciona una variante válida que
    // tenga el nuevo valor y actualiza el resto de atributos con esa variante.
    const nextVariant = compatibleVariants[0] || variants.find((variant) => (
      sameValue(variant.attributes?.[definition.key], value)
    ));

    if (nextVariant) onSelect(nextVariant);
  }

  return (
    <div className="shop-variant-selector">
      {availableDefinitions.map((definition) => {
        const options = getOptions(definition);
        const currentValue = selectedAttributes[definition.key] ?? '';

        return (
          <label className="shop-form-field" key={definition.key}>
            <span>{definition.label}</span>
            <select
              value={currentValue}
              onChange={(event) => handleChange(definition, event.target.value)}
            >
              {options.map((option) => (
                <option key={String(option)} value={String(option)}>
                  {String(option)}
                </option>
              ))}
            </select>
          </label>
        );
      })}
    </div>
  );
}
