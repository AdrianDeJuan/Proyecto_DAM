import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [40.4168, -3.7038];

const selectedMarkerIcon = L.divIcon({
  className: 'revendia-location-marker',
  html: '<span></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

function MapClickHandler({ onChange }) {
  useMapEvents({
    click(event) {
      onChange({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng
      });
    }
  });
  return null;
}

function MapCenter({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.setView(position, Math.max(map.getZoom(), 14), { animate: true });
    }
  }, [map, position?.[0], position?.[1]]);

  return null;
}

export default function LocationMapPicker({ latitude, longitude, onChange, height = 340 }) {
  const position = useMemo(() => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (latitude === '' || longitude === '' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }
    return [lat, lng];
  }, [latitude, longitude]);

  return (
    <div className="location-map-picker" style={{ height }}>
      <MapContainer
        center={position || DEFAULT_CENTER}
        zoom={position ? 14 : 5}
        scrollWheelZoom
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
        />
        <MapClickHandler onChange={onChange} />
        <MapCenter position={position} />
        {position && (
          <Marker
            position={position}
            icon={selectedMarkerIcon}
            draggable
            eventHandlers={{
              dragend(event) {
                const point = event.target.getLatLng();
                onChange({ latitude: point.lat, longitude: point.lng });
              }
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}
