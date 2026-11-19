import { useEffect, useState } from 'react';

const EMPTY = {
  name: '',
  description: '',
  images: '',
  productAttributes: [],
  variantAttributes: [],
  isActive: true
};

function normalizeAttributes(attributes = []) {
  return (attributes || []).map((attribute) => ({
    key: attribute.key || '',
    label: attribute.label || '',
    type: attribute.type || 'text',
    required: attribute.required === true,
    options: attribute.options || []
  }));
}

function createAttribute(existing = []) {
  const existingKeys = new Set(existing.map((attribute) => attribute.key));
  let index = 1;
  while (existingKeys.has(`attribute_${index}`)) index += 1;

  return {
    key: `attribute_${index}`,
    label: 'Nuevo atributo',
    type: 'text',
    required: false,
    options: []
  };
}

function validateDefinitions(definitions, label) {
  const keys = new Set();
  for (const definition of definitions) {
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(definition.key)) {
      return `${label}: la clave "${definition.key}" no es válida. Usa letras, números y guion bajo.`;
    }
    if (keys.has(definition.key)) {
      return `${label}: la clave "${definition.key}" está repetida.`;
    }
    keys.add(definition.key);
    if (!definition.label.trim()) return `${label}: todos los atributos necesitan un nombre.`;
    if (definition.type === 'select' && !definition.options.length) {
      return `${label}: "${definition.label}" necesita al menos una opción.`;
    }
  }
  return '';
}

export default function CategoryForm({
  initialValues,
  onSubmit,
  onCancel,
  submitting = false
}) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');

  useEffect(() => {
    setForm({
      ...EMPTY,
      name: initialValues?.name || '',
      description: initialValues?.description || '',
      images: (initialValues?.images || []).map((image) => image.url || image).filter(Boolean).join('\n'),
      productAttributes: normalizeAttributes(initialValues?.productAttributes),
      variantAttributes: normalizeAttributes(initialValues?.variantAttributes),
      isActive: initialValues?.isActive !== false
    });
    setError('');
  }, [initialValues]);

  function change(event) {
    const { name, value, checked, type } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value
    }));
  }

  function addAttribute(scope) {
    setForm((current) => ({
      ...current,
      [scope]: [...current[scope], createAttribute(current[scope])]
    }));
  }

  function updateAttribute(scope, index, changes) {
    setForm((current) => ({
      ...current,
      [scope]: current[scope].map((attribute, currentIndex) => (
        currentIndex === index ? { ...attribute, ...changes } : attribute
      ))
    }));
  }

  function removeAttribute(scope, index) {
    setForm((current) => ({
      ...current,
      [scope]: current[scope].filter((_, currentIndex) => currentIndex !== index)
    }));
  }

  async function submit(event) {
    event.preventDefault();
    if (form.name.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }

    const productError = validateDefinitions(form.productAttributes, 'Atributos del producto');
    const variantError = validateDefinitions(form.variantAttributes, 'Atributos de las variantes');
    if (productError || variantError) {
      setError(productError || variantError);
      return;
    }

    const imageUrls = form.images.split('\n').map((url) => url.trim()).filter(Boolean);
    if (imageUrls.length > 10) {
      setError('Puedes asociar como máximo 10 imágenes.');
      return;
    }
    const invalidImageUrl = imageUrls.some((url) => {
      try {
        return !['http:', 'https:'].includes(new URL(url).protocol);
      } catch {
        return true;
      }
    });
    if (invalidImageUrl) {
      setError('Todas las imágenes deben ser URL válidas que empiecen por http o https.');
      return;
    }

    setError('');
    await onSubmit({
      name: form.name.trim(),
      description: form.description.trim(),
      productAttributes: form.productAttributes.map((attribute) => ({
        ...attribute,
        label: attribute.label.trim(),
        key: attribute.key.trim(),
        options: attribute.type === 'select' ? attribute.options : []
      })),
      variantAttributes: form.variantAttributes.map((attribute) => ({
        ...attribute,
        label: attribute.label.trim(),
        key: attribute.key.trim(),
        options: attribute.type === 'select' ? attribute.options : []
      })),
      imageUrls,
      isActive: form.isActive
    });
  }

  function renderAttributeEditor(scope, title, description) {
    return (
      <section className="category-attributes-section">
        <div className="category-attributes-heading">
          <div>
            <h3>{title}</h3>
            <p className="form-section-description">{description}</p>
          </div>
          <button type="button" className="button button-secondary" onClick={() => addAttribute(scope)}>
            + Añadir campo
          </button>
        </div>

        {form[scope].length === 0 ? (
          <p className="empty-inline">No hay campos configurados.</p>
        ) : (
          <div className="category-attribute-list">
            {form[scope].map((attribute, index) => (
              <article className="category-attribute-editor" key={`${scope}-${index}`}>
                <div className="form-grid">
                  <label>
                    <span>Etiqueta</span>
                    <input
                      value={attribute.label}
                      maxLength={80}
                      onChange={(event) => updateAttribute(scope, index, { label: event.target.value })} />
                  </label>
                  <label>
                    <span>Clave interna</span>
                    <input
                      value={attribute.key}
                      onChange={(event) => updateAttribute(scope, index, { key: event.target.value })} />
                    <small className="hint">Se guarda como propiedad del documento.</small>
                  </label>
                  <label>
                    <span>Tipo de campo</span>
                    <select
                      value={attribute.type}
                      onChange={(event) => updateAttribute(scope, index, {
                        type: event.target.value,
                        options: event.target.value === 'select' ? attribute.options : []
                      })}>
                      <option value="text">Texto</option>
                      <option value="textarea">Texto largo</option>
                      <option value="number">Número</option>
                      <option value="select">Lista de opciones</option>
                      <option value="boolean">Sí / No</option>
                    </select>
                  </label>
                  <label className="checkbox-field">
                    <span>Obligatorio</span>
                    <input
                      type="checkbox"
                      checked={attribute.required}
                      onChange={(event) => updateAttribute(scope, index, { required: event.target.checked })} />
                  </label>
                  {attribute.type === 'select' && (
                    <label className="full-width">
                      <span>Opciones (una por línea)</span>
                      <textarea
                        rows="3"
                        value={attribute.options.join('\n')}
                        onChange={(event) => updateAttribute(scope, index, {
                          options: [...new Set(event.target.value.split('\n').map((option) => option.trim()).filter(Boolean))]
                        })}
                        placeholder={'Blanco\nNegro\nAzul'} />
                    </label>
                  )}
                </div>
                <div className="category-attribute-actions">
                  <button type="button" className="button button-danger button-small" onClick={() => removeAttribute(scope, index)}>
                    Eliminar campo
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <form className="card form-card" onSubmit={submit}>
      <div className="form-grid">
        <label>
          <span>Nombre *</span>
          <input name="name" value={form.name} onChange={change} maxLength="100" required />
        </label>
        <label className="checkbox-field">
          <span>Categoría activa</span>
          <input type="checkbox" name="isActive" checked={form.isActive} onChange={change} />
        </label>
        <label className="full-width">
          <span>Descripción</span>
          <textarea name="description" rows="3" maxLength="1000" value={form.description} onChange={change} />
        </label>
      </div>

      <h2 className="form-section-title">Configuración de atributos</h2>
      <p className="form-section-description">
        Define qué campos verá el formulario del producto y cuáles aparecerán al crear cada variante.
      </p>
      {renderAttributeEditor('productAttributes', 'Atributos del producto', 'Características compartidas por todas las variantes.')}
      {renderAttributeEditor('variantAttributes', 'Atributos de las variantes', 'Características que pueden cambiar entre las opciones comprables.')}

      <label className="full-width">
        <span>URLs de imágenes de la categoría (una por línea)</span>
        <textarea
          name="images"
          rows="3"
          value={form.images}
          onChange={change}
          placeholder="https://..." />
        <small className="hint">La primera URL será la imagen principal. Máximo 10.</small>
      </label>

      {initialValues?.slug && <p className="hint">Slug generado: <strong>{initialValues.slug}</strong></p>}
      {error && <div className="alert error">{error}</div>}
      <div className="form-actions">
        <button type="button" className="button button-ghost" onClick={onCancel}>Cancelar</button>
        <button className="button" disabled={submitting}>{submitting ? 'Guardando…' : 'Guardar categoría'}</button>
      </div>
    </form>
  );
}
