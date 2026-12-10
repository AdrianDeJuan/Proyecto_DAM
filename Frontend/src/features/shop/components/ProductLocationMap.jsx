import { Circle, MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

function getCoordinates(location) {
  if (
    location?.publicLatitude === null || location?.publicLatitude === undefined || location?.publicLatitude === '' ||
    location?.publicLongitude === null || location?.publicLongitude === undefined || location?.publicLongitude === ''
  ) {
    return null;
  }

  const latitude = Number(location.publicLatitude);
  const longitude = Number(location.publicLongitude);

  if (
    !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
    !Number.isFinite(longitude) || longitude < -180 || longitude > 180
  ) {
    return null;
  }

  return [latitude, longitude];
}

export default function ProductLocationMap({ location }) {
  const center = getCoordinates(location);
  const radiusValue = location?.approximationRadiusMeters == null
    ? Number.NaN
    : Number(location.approximationRadiusMeters);
  const radius = Number.isFinite(radiusValue)
    ? Math.min(2000, Math.max(100, radiusValue))
    : 500;

  if (!center) {
    return (
      <section className="shop-product-location" aria-labelledby="shop-product-location-title">
        <div className="shop-product-location-heading">
          <div>
            <span className="shop-panel-eyebrow">Punto de venta</span>
            <h2 id="shop-product-location-title">Ubicación del producto</h2>
          </div>
        </div>
        <p className="shop-product-location-unavailable">
          Todavía no hay coordenadas disponibles para mostrar este punto de venta en el mapa.
          {location?.city ? ` Ciudad: ${location.city}.` : ''}
        </p>
      </section>
    );
  }

  const zoom = radius >= 1500 ? 12 : radius >= 800 ? 13 : 14;

  return (
    <section className="shop-product-location" aria-labelledby="shop-product-location-title">
      <div className="shop-product-location-heading">
        <div>
          <span className="shop-panel-eyebrow">Punto de venta</span>
          <h2 id="shop-product-location-title">Ubicación del producto</h2>
          <p>{location?.city || 'Zona del vendedor'}</p>
        </div>
        <span className="shop-product-location-badge">Zona aproximada</span>
      </div>

      <div className="shop-product-location-map">
        <MapContainer
          center={center}
          zoom={zoom}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
          />
          <Circle
            center={center}
            radius={radius}
            pathOptions={{
              color: '#2563eb',
              weight: 2,
              fillColor: '#3b82f6',
              fillOpacity: 0.2
            }}
          />
        </MapContainer>
      </div>

      <p className="shop-product-location-privacy">
        La zona mostrada es aproximada para proteger la dirección exacta del vendedor.
      </p>
    </section>
  );
}
