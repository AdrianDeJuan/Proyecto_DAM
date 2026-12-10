import { useEffect, useMemo, useState } from 'react';
import DynamicAttributesFields from '../../../shared/components/forms/DynamicAttributesFields';

const EMPTY_FORM = {
  name: '',
  description: '',
  category: '',
  seller: '',
  location: '',
  attributes: {},
  productImages: ''
};

const relationId = (value) => (typeof value === 'object' && value !== null ? value._id : value) || '';

function toFormValues(product) {
  return {
    ...EMPTY_FORM,
    name: product?.name || '',
    description: product?.description || '',
    category: relationId(product?.category),
    seller: relationId(product?.seller),
    location: relationId(product?.location),
    attributes: product?.attributes || {},
    productImages: (product?.images || []).map((image) => image.url || image).filter(Boolean).join('\n')
  };
}

function selectedOptions(options, selectedId, selectedObject) {
  if (!selectedId || options.some((option) => option._id === selectedId) || !selectedObject?._id) return options;
  return [selectedObject, ...options];
}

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

  const categoryOptions = useMemo(() => selectedOptions(
    categories,
    relationId(initialValues?.category),
    initialValues?.category
  ), [categories, initialValues]);
  const sellerOptions = useMemo(() => selectedOptions(
    sellers,
    relationId(initialValues?.seller),
    initialValues?.seller
  ), [sellers, initialValues]);
  const selectedSeller = sellerOptions.find((seller) => String(seller._id) === String(form.seller));
  const selectedSellerUserId = relationId(selectedSeller?.user);
  const locationOptions = useMemo(() => {
    const ownedLocations = locations.filter((location) => (
      location.isActive !== false &&
      !location.deletedAt &&
      String(relationId(location.user)) === String(selectedSellerUserId)
    ));
    const originalSellerId = relationId(initialValues?.seller);
    const sameSeller = !initialValues || String(form.seller) === String(originalSellerId);
    const currentLocation = sameSeller ? initialValues?.location : null;
    return selectedOptions(ownedLocations, relationId(currentLocation), currentLocation);
  }, [locations, selectedSellerUserId, initialValues, form.seller]);

  const selectedCategory = categoryOptions.find((category) => String(category._id) === String(form.category));
  const productDefinitions = selectedCategory?.productAttributes || [];

  function change(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'category' ? { attributes: {} } : {}),
      ...(name === 'seller' ? { location: '' } : {})
    }));
    setErrors((current) => ({ ...current, [name]: '' }));
  }

  function changeAttribute(key, value) {
    setForm((current) => ({
      ...current,
      attributes: { ...current.attributes, [key]: value }
    }));
    setErrors((current) => ({ ...current, [key]: '' }));
  }

  function validate() {
    const next = {};
    if (form.name.trim().length < 2 || form.name.trim().length > 120) next.name = 'El nombre debe tener entre 2 y 120 caracteres.';
    if (form.description.trim().length < 5 || form.description.trim().length > 2000) next.description = 'La descripción debe tener entre 5 y 2000 caracteres.';
    if (!form.category) next.category = 'Selecciona una categoría.';
    if (!form.seller) next.seller = 'Selecciona un vendedor.';
    if (!form.location) next.location = 'Selecciona una ubicación.';
    Object.assign(next, validateAttributes(productDefinitions, form.attributes));

    const imageUrls = form.productImages.split('\n').map((url) => url.trim()).filter(Boolean);
    if (imageUrls.length > 10) next.productImages = 'Puedes asociar como máximo 10 imágenes del producto.';
    else if (imageUrls.some((url) => {
      try {
        return !['http:', 'https:'].includes(new URL(url).protocol);
      } catch {
        return true;
      }
    })) next.productImages = 'Las imágenes deben ser URL http o https válidas.';

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(event) {
    event.preventDefault();
    if (!validate()) return;

    await onSubmit({
      productData: {
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category,
        seller: form.seller,
        location: form.location,
        attributes: form.attributes,
      },
      imageUrls: form.productImages.split('\n').map((url) => url.trim()).filter(Boolean)
    });
  }

  return (
    <form className="card form-card" onSubmit={submit} noValidate>
      <h2 className="form-section-title">Información general</h2>
      <div className="form-grid">
        <label>
          <span>Nombre *</span>
          <input name="name" value={form.name} onChange={change} maxLength={120} placeholder="Camiseta básica" />
          {errors.name && <small className="field-error">{errors.name}</small>}
        </label>
        <label>
          <span>Categoría *</span>
          <select name="category" value={form.category} onChange={change}>
            <option value="">Selecciona una categoría</option>
            {categoryOptions.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
          </select>
          {errors.category && <small className="field-error">{errors.category}</small>}
        </label>
        <label>
          <span>Vendedor *</span>
          <select name="seller" value={form.seller} onChange={change}>
            <option value="">Selecciona un vendedor</option>
            {sellerOptions.map((seller) => (
              <option key={seller._id} value={seller._id}>
                {seller.displayName || seller.user?.name || seller._id}
              </option>
            ))}
          </select>
          {errors.seller && <small className="field-error">{errors.seller}</small>}
        </label>
        <label>
          <span>Ubicación *</span>
          <select name="location" value={form.location} onChange={change}>
            <option value="">Selecciona una ubicación</option>
            {locationOptions.map((location) => (
              <option key={location._id} value={location._id}>
                {[location.city, location.street, location.postalCode].filter(Boolean).join(' · ')}
              </option>
            ))}
          </select>
          {errors.location && <small className="field-error">{errors.location}</small>}
          {form.seller && locationOptions.length === 0 && <small className="hint">Este vendedor todavía no tiene puntos de venta activos.</small>}
        </label>
        <label className="full-width">
          <span>Descripción *</span>
          <textarea name="description" value={form.description} onChange={change} maxLength={2000} rows="5" placeholder="Describe el producto..." />
          <small className="counter">{form.description.length}/2000</small>
          {errors.description && <small className="field-error">{errors.description}</small>}
        </label>
      </div>

      <h2 className="form-section-title">Características del producto</h2>
      {form.category ? (
        <DynamicAttributesFields
          definitions={productDefinitions}
          values={form.attributes}
          onChange={changeAttribute}
          errors={errors}
          emptyMessage="Esta categoría no define atributos generales adicionales."
        />
      ) : <p className="form-section-description">Selecciona una categoría para ver los campos que tiene configurados.</p>}

      <h2 className="form-section-title">Imágenes del producto</h2>
      <label className="full-width">
        <span>URLs de imágenes (una por línea)</span>
        <textarea name="productImages" value={form.productImages} onChange={change} rows="4" placeholder="https://..." />
        <small className="hint">La primera URL será la imagen principal. Máximo 10.</small>
        {errors.productImages && <small className="field-error">{errors.productImages}</small>}
      </label>

      <p className="form-section-description">
        El producto se guardará como borrador. Después podrás añadir todas las variantes que necesites.
      </p>
      <div className="form-actions">
        <button type="button" className="button button-ghost" onClick={() => window.history.back()}>Cancelar</button>
        <button className="button" disabled={submitting}>{submitting ? 'Guardando…' : submitLabel}</button>
      </div>
    </form>
  );
}
