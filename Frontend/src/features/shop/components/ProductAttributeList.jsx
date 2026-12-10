export default function ProductAttributeList({ definitions = [], values = {} }) {
  const attributes = definitions.filter((definition) => (
    values[definition.key] !== undefined
    && values[definition.key] !== null
    && values[definition.key] !== ''
  ));

  if (!attributes.length) return null;

  return (
    <dl className="shop-product-attributes">
      {attributes.map((definition) => (
        <div key={definition.key}>
          <dt>{definition.label}</dt>
          <dd>{String(values[definition.key])}</dd>
        </div>
      ))}
    </dl>
  );
}
