import { useEffect, useState } from 'react';
const EMPTY = {
  product: '',
  model: '',
  color: '',
  price: '',
  stock: '1',
  status: 'available',
  extraAttributes: '',
  images: '',
  isActive: true
};
const idOf = (value) => value && typeof value === 'object' ? value._id : value;
function attributesToText(value) {
  if (!value) return '';
  try {
    return Object.entries(value instanceof Map ? Object.fromEntries(value) : value).map(([key, item]) => `${key}=${item}`).join('\n');
  } catch {
    return '';
  }
}
export default function VariantForm({
  initialValues,
  options = {},
  onSubmit,
  onCancel,
  submitting = false
}) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  useEffect(() => {
    setForm({
      ...EMPTY,
      product: idOf(initialValues?.product) || '',
      model: initialValues?.model || '',
      color: initialValues?.color || '',
      price: initialValues?.price ?? '',
      stock: String(initialValues?.stock ?? 1),
      status: initialValues?.status || 'available',
      extraAttributes: attributesToText(initialValues?.extraAttributes),
      images: (initialValues?.images || []).map((image) => image.url || image).filter(Boolean).join('\n'),
      isActive: initialValues?.isActive !== false
    });
    setError('');
  }, [initialValues]);
  const products = [...(options.products || [])];
  if (
    initialValues?.product?._id &&
    !products.some((item) => item._id === initialValues.product._id)
  )
    products.unshift(initialValues.product);
  function change(event) {
    const {
      name,
      value,
      checked,
      type
    } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value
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
    if (
      form.price === '' ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      setError('Indica un precio válido y un stock entero no negativo.');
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
    const extraAttributes = {};
    for (const line of form.extraAttributes.split('\n').map((entry) => entry.trim()).filter(Boolean)) {
      const separator = line.indexOf('=');
      if (separator < 1) {
        setError('Los atributos deben tener formato clave=valor, uno por línea.');
        return;
      }
      extraAttributes[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
    }
    setError('');
    const payload = {
      product: form.product,
      model: form.model.trim(),
      color: form.color.trim(),
      price,
      stock,
      status: form.status,
      extraAttributes,
      imageUrls,
      isActive: form.isActive
    };
    if (initialValues && String(idOf(initialValues.product)) === String(form.product)) delete payload.product;
    await onSubmit(payload);
  }
  return <form
    className="card form-card"
    onSubmit={submit}>
    <div className="form-grid">
      <label>
        <span>Producto *</span>
        <select
          name="product"
          value={form.product}
          onChange={change}
          required>
          <option value="">Selecciona un producto</option>
          {products.map((item) => <option
            key={item._id}
            value={item._id}>{item.name} · {item.slug}</option>)}
        </select>
      </label>
      {initialValues?.sku && <label>
        <span>SKU (generado automáticamente)</span>
        <input
          value={initialValues.sku}
          readOnly />
      </label>}
      <label>
        <span>Modelo</span>
        <input
          name="model"
          value={form.model}
          onChange={change}
          maxLength="120" />
      </label>
      <label>
        <span>Color</span>
        <input
          name="color"
          value={form.color}
          onChange={change}
          maxLength="80" />
      </label>
      <label>
        <span>Precio (€) *</span>
        <input
          type="number"
          name="price"
          min="0"
          step="0.01"
          value={form.price}
          onChange={change}
          required />
      </label>
      <label>
        <span>Stock *</span>
        <input
          type="number"
          name="stock"
          min="0"
          step="1"
          value={form.stock}
          onChange={change}
          required />
      </label>
      <label>
        <span>Estado</span>
        <select
          name="status"
          value={form.status}
          onChange={change}>
          <option value="available">Disponible</option>
          <option value="reserved">Reservada</option>
          <option value="sold">Vendida</option>
        </select>
      </label>
      <label className="checkbox-field">
        <span>Variante activa</span>
        <input
          type="checkbox"
          name="isActive"
          checked={form.isActive}
          onChange={change} />
      </label>
      <label className="full-width">
        <span>Atributos adicionales (clave=valor, uno por línea)</span>
        <textarea
          name="extraAttributes"
          rows="4"
          value={form.extraAttributes}
          onChange={change}
          placeholder={'talla=M\ncapacidad=256GB'} />
      </label>
      <label className="full-width">
        <span>URLs de imágenes de la variante (una por línea)</span>
        <textarea
          name="images"
          rows="4"
          value={form.images}
          onChange={change}
          placeholder="https://..." />
        <small className="hint">
          Las imágenes se asociarán solo a esta variante. La primera URL será la imagen principal.
          Máximo 10.
        </small>
      </label>
    </div>
    <p className="hint">El SKU se genera automáticamente al crear la variante y no se modifica al editarla.</p>
    {error && <div className="alert error">{error}</div>}
    {products.length === 0 && <div className="alert error">No hay productos activos disponibles. Crea o activa un producto primero.</div>}
    <div className="form-actions">
      <button
        type="button"
        className="button button-ghost"
        onClick={onCancel}>Cancelar</button>
      <button
        className="button"
        disabled={submitting || products.length === 0}>
        {submitting ? 'Guardando…' : 'Guardar variante'}
      </button>
    </div>
  </form>;
}
