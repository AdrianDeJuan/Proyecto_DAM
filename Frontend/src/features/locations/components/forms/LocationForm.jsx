import { useEffect, useMemo, useState } from 'react';
import LocationMapPicker from '../LocationMapPicker';
import { geocodeLocation } from '../../../../services/location.service';

const EMPTY = {
  user: '',
  city: '',
  street: '',
  postalCode: '',
  country: 'España',
  latitude: '',
  longitude: '',
  images: '',
  isActive: true
};

const idOf = (value) => value && typeof value === 'object' ? value._id : value;

export default function LocationForm({
  initialValues,
  sellers = [],
  onSubmit,
  onCancel,
  submitting = false
}) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeLabel, setGeocodeLabel] = useState('');

  useEffect(() => {
    setForm({
      ...EMPTY,
      user: idOf(initialValues?.user) || '',
      city: initialValues?.city || '',
      street: initialValues?.street || '',
      postalCode: initialValues?.postalCode || '',
      country: initialValues?.country || 'España',
      latitude: initialValues?.latitude ?? '',
      longitude: initialValues?.longitude ?? '',
      images: (initialValues?.images || []).map((image) => image.url || image).filter(Boolean).join('\n'),
      isActive: initialValues?.isActive !== false
    });
    setGeocodeLabel(initialValues?.formattedAddress || '');
    setError('');
  }, [initialValues]);

  const sellerOptions = useMemo(() => (
    sellers.filter((seller) => seller.isActive !== false && !seller.deletedAt && seller.user?._id)
  ), [sellers]);

  function change(event) {
    const { name, value, checked, type } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
      ...(['city', 'street', 'postalCode', 'country'].includes(name)
        ? { latitude: '', longitude: '' }
        : {})
    }));
    if (['city', 'street', 'postalCode', 'country'].includes(name)) setGeocodeLabel('');
    setError('');
  }

  function setCoordinates({ latitude, longitude }) {
    setForm((current) => ({ ...current, latitude, longitude }));
    setGeocodeLabel('Punto seleccionado manualmente en el mapa');
    setError('');
  }

  async function searchAddress() {
    if (!form.city.trim()) {
      setError('Introduce al menos la ciudad para buscar la dirección.');
      return;
    }

    setGeocoding(true);
    setError('');
    try {
      const result = await geocodeLocation({
        city: form.city.trim(),
        street: form.street.trim(),
        postalCode: form.postalCode.trim(),
        country: form.country.trim() || 'España'
      });
      setForm((current) => ({
        ...current,
        latitude: result.latitude,
        longitude: result.longitude
      }));
      setGeocodeLabel(result.formattedAddress || 'Dirección localizada');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo localizar la dirección. También puedes pulsar directamente sobre el mapa.');
    } finally {
      setGeocoding(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!initialValues && !form.user) {
      setError('Selecciona el vendedor propietario de esta ubicación.');
      return;
    }
    if (!form.city.trim()) {
      setError('La ciudad es obligatoria.');
      return;
    }
    const latitude = Number(form.latitude);
    const longitude = Number(form.longitude);
    if (form.latitude === '' || form.longitude === '' || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setError('Busca la dirección o selecciona un punto directamente en el mapa.');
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

    const payload = {
      city: form.city.trim(),
      street: form.street.trim(),
      postalCode: form.postalCode.trim(),
      country: form.country.trim() || 'España',
      latitude,
      longitude,
      imageUrls,
      isActive: form.isActive
    };
    if (!initialValues) payload.user = form.user;

    setError('');
    await onSubmit(payload);
  }

  return (
    <form className="card form-card" onSubmit={submit}>
      <div className="form-grid">
        {!initialValues ? (
          <label className="full-width">
            <span>Vendedor propietario *</span>
            <select name="user" value={form.user} onChange={change} required>
              <option value="">Selecciona un vendedor</option>
              {sellerOptions.map((seller) => (
                <option key={seller.user._id} value={seller.user._id}>
                  {seller.displayName || seller.user.name || seller.user.email} · {seller.user.email}
                </option>
              ))}
            </select>
            {sellerOptions.length === 0 && <small className="field-error">No hay vendedores activos disponibles.</small>}
          </label>
        ) : (
          <label className="full-width">
            <span>Vendedor propietario</span>
            <input value={initialValues.user?.profile?.name || initialValues.user?.email || 'Vendedor'} readOnly />
            <small className="hint">El propietario no se puede cambiar después de crear la ubicación.</small>
          </label>
        )}

        <label>
          <span>Ciudad *</span>
          <input name="city" value={form.city} onChange={change} maxLength={120} required />
        </label>
        <label>
          <span>Calle / dirección</span>
          <input name="street" value={form.street} onChange={change} maxLength={200} />
        </label>
        <label>
          <span>Código postal</span>
          <input name="postalCode" value={form.postalCode} onChange={change} maxLength={20} />
        </label>
        <label>
          <span>País</span>
          <input name="country" value={form.country} onChange={change} maxLength={100} />
        </label>
        <label className="checkbox-field">
          <span>Ubicación activa</span>
          <input type="checkbox" name="isActive" checked={form.isActive} onChange={change} />
        </label>

        <div className="full-width location-map-section">
          <div className="location-map-heading">
            <div>
              <h3>Seleccionar punto en el mapa</h3>
              <p className="hint">Busca la dirección o pulsa en el mapa. Puedes arrastrar el marcador para ajustar la posición.</p>
            </div>
            <button type="button" className="button button-ghost" onClick={searchAddress} disabled={geocoding || submitting}>
              {geocoding ? 'Buscando…' : 'Buscar dirección'}
            </button>
          </div>
          <LocationMapPicker
            latitude={form.latitude}
            longitude={form.longitude}
            onChange={setCoordinates}
          />
          {geocodeLabel && <small className="hint">{geocodeLabel}</small>}
          {form.latitude !== '' && form.longitude !== '' && (
            <small className="hint">Coordenadas seleccionadas: {Number(form.latitude).toFixed(6)}, {Number(form.longitude).toFixed(6)}</small>
          )}
        </div>

        <label className="full-width">
          <span>URLs de imágenes de la ubicación (una por línea)</span>
          <textarea name="images" rows="4" value={form.images} onChange={change} placeholder="https://..." />
          <small className="hint">La primera URL será la imagen principal. Máximo 10.</small>
        </label>
      </div>

      {error && <div className="alert error">{error}</div>}
      <div className="form-actions">
        <button type="button" className="button button-ghost" onClick={onCancel}>Cancelar</button>
        <button className="button" disabled={submitting || geocoding || (!initialValues && sellerOptions.length === 0)}>
          {submitting ? 'Guardando…' : 'Guardar ubicación'}
        </button>
      </div>
    </form>
  );
}
