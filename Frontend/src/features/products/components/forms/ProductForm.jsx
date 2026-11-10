import { useEffect, useMemo, useState } from 'react';

const EMPTY_FORM = {
  name: '',
  description: '',
  category: '',
  seller: '',
  location: '',
  status: 'available',
  productIsActive: true,
  model: '',
  color: '',
  price: '',
  stock: '1',
  variantIsActive: true,
  productImages: '',
  variantImages: ''
};

const relationId = (value) => (typeof value === 'object' && value !== null ? value._id : value) || '';

function toFormValues(product) {
  const variant = product?.variants?.[0] || {};
  return {
    ...EMPTY_FORM,
    name: product?.name || '',
    description: product?.description || '',
    category: relationId(product?.category),
    seller: relationId(product?.seller),
    location: relationId(product?.location),
    status: product?.status || 'available',
    productIsActive: product?.isActive !== false,
    model: variant.model || '',
    color: variant.color || '',
    price: variant.price ?? '',
    stock: variant.stock ?? 1,
    variantIsActive: variant.isActive !== false,
    productImages: (product?.images || []).map((image) => image.url || image).filter(Boolean).join('\n'),
    variantImages: (variant?.images || []).map((image) => image.url || image).filter(Boolean).join('\n')
  };
}

function selectedOptions(options, selectedId, selectedObject) {
  if (!selectedId || options.some((option) => option._id === selectedId) || !selectedObject?._id) return options;
  return [selectedObject,
    ...options];
}

export default function ProductForm({
  initialValues,
  categories = [],
  sellers = [],
  locations = [],
  onSubmit,
  submitLabel = 'Guardar producto',
  submitting = false
}) {
  const [form, setForm] = useState(() => toFormValues(initialValues));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm(toFormValues(initialValues));
    setErrors({});
  }, [initialValues]);

  const categoryOptions = useMemo(
    () => selectedOptions(categories,
      relationId(initialValues?.category),
      initialValues?.category),
    [categories,
      initialValues]
  );
  const sellerOptions = useMemo(
    () => selectedOptions(sellers,
      relationId(initialValues?.seller),
      initialValues?.seller),
    [sellers,
      initialValues]
  );
  const locationOptions = useMemo(
    () => selectedOptions(locations,
      relationId(initialValues?.location),
      initialValues?.location),
    [locations,
      initialValues]
  );

  function change(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value
    }));
    setErrors((current) => ({
      ...current,
      [name]: ''
    }));
  }

  function validate() {
    const next = {};
    if (form.name.trim().length < 2 || form.name.trim().length > 120) next.name = 'El nombre debe tener entre 2 y 120 caracteres.';
    if (
      form.description.trim().length < 5 ||
      form.description.trim().length > 2000
    )
      next.description = 'La descripción debe tener entre 5 y 2000 caracteres.';
    if (!form.category) next.category = 'Selecciona una categoría.';
    if (!form.seller) next.seller = 'Selecciona un vendedor.';
    if (!form.location) next.location = 'Selecciona una ubicación.';
    if (
      form.price === '' ||
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) < 0
    )
      next.price = 'Indica un precio válido (0 o superior).';
    if (
      form.stock === '' ||
      !Number.isInteger(Number(form.stock)) ||
      Number(form.stock) < 0
    )
      next.stock = 'El stock debe ser un entero igual o superior a 0.';

    const productImageUrls = form.productImages.split('\n').map((url) => url.trim()).filter(Boolean);
    const variantImageUrls = form.variantImages.split('\n').map((url) => url.trim()).filter(Boolean);
    const hasInvalidUrl = (urls) => urls.some((url) => {
      try {
        const parsed = new URL(url);
        return !['http:', 'https:'].includes(parsed.protocol);
      } catch {
        return true;
      }
    });

    if (productImageUrls.length > 10) {
      next.productImages = 'Puedes asociar como máximo 10 imágenes del producto.';
    } else if (hasInvalidUrl(productImageUrls)) {
      next.productImages = 'Las imágenes del producto deben ser URL http o https válidas.';
    }

    if (variantImageUrls.length > 10) {
      next.variantImages = 'Puedes asociar como máximo 10 imágenes de la variante.';
    } else if (hasInvalidUrl(variantImageUrls)) {
      next.variantImages = 'Las imágenes de la variante deben ser URL http o https válidas.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(event) {
    event.preventDefault();
    if (!validate()) return;

    await onSubmit({
      product: {
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category,
        seller: form.seller,
        location: form.location,
        status: form.status,
        isActive: form.productIsActive
      },
      variant: {
        model: form.model.trim(),
        color: form.color.trim(),
        price: Number(form.price),
        stock: Number(form.stock),
        isActive: form.variantIsActive
      },
      productImageUrls: form.productImages.split('\n').map((url) => url.trim()).filter(Boolean),
      variantImageUrls: form.variantImages.split('\n').map((url) => url.trim()).filter(Boolean)
    });
  }

  return (
    <form
      className="card form-card"
      onSubmit={submit}
      noValidate>
      <h2 className="form-section-title">Información del producto</h2>

      <div className="form-grid">
        <label>
          <span>Nombre *</span>

          <input
            name="name"
            value={form.name}
            onChange={change}
            maxLength={120}
            placeholder="MacBook Air M1" />

          {errors.name && <small className="field-error">{errors.name}</small>}
        </label>

        <label>
          <span>Categoría *</span>

          <select
            name="category"
            value={form.category}
            onChange={change}>
            <option value="">Selecciona una categoría</option>

            {categoryOptions.map((category) => <option
              key={category._id}
              value={category._id}>{category.name}</option>)}
          </select>

          {errors.category && <small className="field-error">{errors.category}</small>}
        </label>

        <label>
          <span>Vendedor *</span>

          <select
            name="seller"
            value={form.seller}
            onChange={change}>
            <option value="">Selecciona un vendedor</option>

            {sellerOptions.map((seller) => (
              <option
                key={seller._id}
                value={seller._id}>
                {seller.displayName || seller.user?.name || seller._id}
              </option>
            ))}
          </select>

          {errors.seller && <small className="field-error">{errors.seller}</small>}
        </label>

        <label>
          <span>Ubicación *</span>

          <select
            name="location"
            value={form.location}
            onChange={change}>
            <option value="">Selecciona una ubicación</option>

            {locationOptions.map((location) => (
              <option
                key={location._id}
                value={location._id}>
                {[location.city,
                location.street,
                location.postalCode].filter(Boolean).join(' · ')}
              </option>
            ))}
          </select>

          {errors.location && <small className="field-error">{errors.location}</small>}
        </label>

        <label>
          <span>Estado del producto</span>

          <select
            name="status"
            value={form.status}
            onChange={change}>
            <option value="available">Disponible</option>

            <option value="reserved">Reservado</option>

            <option value="sold">Vendido</option>

            <option value="draft">Borrador</option>
          </select>
        </label>

        <label className="checkbox-field">
          <span>Producto activo</span>

          <input
            name="productIsActive"
            type="checkbox"
            checked={form.productIsActive}
            onChange={(event) => setForm((current) => ({
              ...current,
              productIsActive: event.target.checked
            }))} />
        </label>

        <label className="full-width">
          <span>Descripción *</span>

          <textarea
            name="description"
            value={form.description}
            onChange={change}
            maxLength={2000}
            rows="5"
            placeholder="Describe el producto, su estado y qué incluye..." />

          <small className="counter">{form.description.length}/2000</small>

          {errors.description && <small className="field-error">{errors.description}</small>}
        </label>
      </div>

      <h2 className="form-section-title">Primera variante</h2>

      <p className="form-section-description">
        El SKU se genera automáticamente al guardar.
        El precio y el stock pertenecen a la variante.
      </p>

      {initialValues?.variants?.[0]?.sku ? (
        <label className="full-width">
          <span>SKU (generado automáticamente)</span>

          <input
            value={initialValues.variants[0].sku}
            readOnly />

          <small className="hint">Este identificador se asignó al crear la variante y no se modifica desde este formulario.</small>
        </label>
      ) : null}

      <div className="form-grid">
        <label>
          <span>Precio (€) *</span>

          <input
            name="price"
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={change}
            placeholder="650" />

          {errors.price && <small className="field-error">{errors.price}</small>}
        </label>

        <label>
          <span>Stock *</span>

          <input
            name="stock"
            type="number"
            min="0"
            step="1"
            value={form.stock}
            onChange={change} />

          {errors.stock && <small className="field-error">{errors.stock}</small>}
        </label>

        <label>
          <span>Modelo (opcional)</span>

          <input
            name="model"
            value={form.model}
            onChange={change}
            maxLength={120}
            placeholder="MacBook Air M1 2020" />
        </label>

        <label>
          <span>Color (opcional)</span>

          <input
            name="color"
            value={form.color}
            onChange={change}
            maxLength={80}
            placeholder="Gris espacial" />
        </label>

        <label className="checkbox-field">
          <span>Variante activa</span>

          <input
            name="variantIsActive"
            type="checkbox"
            checked={form.variantIsActive}
            onChange={(event) => setForm((current) => ({
              ...current,
              variantIsActive: event.target.checked
            }))} />
        </label>
      </div>

      <h2 className="form-section-title">Imágenes del producto</h2>

      <label className="full-width">
        <span>URLs de imágenes del producto (una por línea)</span>

        <textarea
          name="productImages"
          value={form.productImages}
          onChange={change}
          rows="4"
          placeholder="https://..." />

        <small className="hint">
          Se asociarán al producto. La primera URL será la imagen principal. Máximo 10.
        </small>

        {errors.productImages && (
          <small className="field-error">{errors.productImages}</small>
        )}
      </label>

      <h2 className="form-section-title">Imágenes de la primera variante</h2>

      <label className="full-width">
        <span>URLs de imágenes de la variante (una por línea)</span>

        <textarea
          name="variantImages"
          value={form.variantImages}
          onChange={change}
          rows="4"
          placeholder="https://..." />

        <small className="hint">
          Se asociarán únicamente a la primera variante. La primera URL será la imagen principal.
          Máximo 10.
        </small>

        {errors.variantImages && (
          <small className="field-error">{errors.variantImages}</small>
        )}
      </label>

      <div className="form-actions">
        <button
          className="button"
          type="submit"
          disabled={submitting}>
          {submitting ? 'Guardando…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
