import { useEffect, useMemo, useState } from 'react';
import DynamicAttributesFields from '../../../shared/components/forms/DynamicAttributesFields';

const EMPTY = {
  product: '',
  price: '',
  stock: '1',
  status: 'available',
  attributes: {},
  images: '',
  isActive: true
};

const idOf = (value) => value && typeof value === 'object' ? value._id : value;

function validateAttributes(definitions, values) {
  const errors = {};
  definitions.forEach((definition) => {
    const value = values[definition.key];
    if (definition.required && (value === undefined || value === null || value === '')) {
      errors[definition.key] = 'Este campo es obligatorio.';
    } else if (definition.type === 'number' && value !== undefined && value !== '' && !Number.isFinite(value)) {
      errors[definition.key] = 'Introduce un número válido.';
    } else if (definition.type === 'select' && value && !(definition.options || []).includes(value)) {
      errors[definition.key] = 'Selecciona una opción válida.';
    }
  });
  return errors;
}

export default function VariantForm({
  initialValues,
  options = {},
  initialProductId = '',
  onSubmit,
  onCancel,
  submitting = false
}) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const products = useMemo(() => {
    const list = [...(options.products || [])];
    const initialProduct = initialValues?.product;
    if (initialProduct?._id && !list.some((item) => String(item._id) === String(initialProduct._id))) {
      list.unshift(initialProduct);
    }
    return list;
  }, [options.products, initialValues]);

  useEffect(() => {
    setForm({
      ...EMPTY,
      product: idOf(initialValues?.product) || initialProductId || '',
      price: initialValues?.price ?? '',
      stock: String(initialValues?.stock ?? 1),
      status: initialValues?.status || 'available',
      attributes: initialValues?.attributes || {},
      images: (initialValues?.images || []).map((image) => image.url || image).filter(Boolean).join('\n'),
      isActive: initialValues?.isActive !== false
    });
    setError('');
  }, [initialValues, initialProductId]);

  const selectedProduct = products.find((product) => String(product._id) === String(form.product));
  const variantDefinitions = selectedProduct?.category?.variantAttributes || [];
  const isProductFixed = Boolean(initialProductId);

  function change(event) {
    const { name, value, checked, type } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
      ...(name === 'product' ? { attributes: {} } : {})
    }));
  }

  function changeAttribute(key, value) {
    setForm((current) => ({
      ...current,
      attributes: { ...current.attributes, [key]: value }
    }));
  }

  async function submit(event) {
    event.preventDefault();
    const price = Number(form.price);
    const stock = Number(form.stock);
    if (!form.product) {
      setError('Selecciona un producto.');
      return;
    }
    if (form.price === '' || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      setError('Indica un precio válido y un stock entero no negativo.');
      return;
    }

    const attributeErrors = validateAttributes(variantDefinitions, form.attributes);
    if (Object.keys(attributeErrors).length) {
      const firstError = Object.values(attributeErrors)[0];
      setError(firstError);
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
    const payload = {
      product: form.product,
      price,
      stock,
      status: form.status,
      attributes: form.attributes,
      imageUrls,
      isActive: form.isActive
    };
    if (initialValues) delete payload.product;
    await onSubmit(payload);
  }

  return (
    <form className="card form-card" onSubmit={submit}>
      <div className="form-grid">
        <label>
          <span>Producto *</span>
          <select
            name="product"
            value={form.product}
            onChange={change}
            required
            disabled={isProductFixed || Boolean(initialValues)}>
            <option value="">Selecciona un producto</option>
            {products.map((item) => (
              <option key={item._id} value={item._id}>{item.name} · {item.slug}</option>
            ))}
          </select>
        </label>
        {initialValues?.sku && (
          <label>
            <span>SKU (generado automáticamente)</span>
            <input value={initialValues.sku} readOnly />
          </label>
        )}
        <label>
          <span>Precio (€) *</span>
          <input type="number" name="price" min="0" step="0.01" value={form.price} onChange={change} required />
        </label>
        <label>
          <span>Stock *</span>
          <input type="number" name="stock" min="0" step="1" value={form.stock} onChange={change} required />
        </label>
        <label>
          <span>Estado</span>
          <select name="status" value={form.status} onChange={change}>
            <option value="available">Disponible</option>
            <option value="reserved">Reservada</option>
            <option value="sold">Vendida</option>
          </select>
        </label>
        <label className="checkbox-field">
          <span>Variante activa</span>
          <input type="checkbox" name="isActive" checked={form.isActive} onChange={change} />
        </label>
      </div>

      <h2 className="form-section-title">Características de la variante</h2>
      {selectedProduct ? (
        <DynamicAttributesFields
          definitions={variantDefinitions}
          values={form.attributes}
          onChange={changeAttribute}
          emptyMessage="La categoría de este producto no tiene atributos específicos para las variantes." />
      ) : <p className="form-section-description">Selecciona un producto para cargar los campos definidos por su categoría.</p>}

      <h2 className="form-section-title">Imágenes de la variante</h2>
      <label className="full-width">
        <span>URLs de imágenes (una por línea)</span>
        <textarea name="images" rows="4" value={form.images} onChange={change} placeholder="https://..." />
        <small className="hint">Imágenes propias de esta variante. La primera URL será la imagen principal. Máximo 10.</small>
      </label>

      {error && <div className="alert error">{error}</div>}
      {products.length === 0 && <div className="alert error">No hay productos activos disponibles. Crea o activa un producto primero.</div>}
      <div className="form-actions">
        <button type="button" className="button button-ghost" onClick={onCancel}>Cancelar</button>
        <button className="button" disabled={submitting || products.length === 0}>
          {submitting ? 'Guardando…' : initialValues ? 'Guardar cambios' : 'Crear variante'}
        </button>
      </div>
    </form>
  );
}
