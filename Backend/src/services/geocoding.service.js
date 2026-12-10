const AppError = require('../utils/app-error');

class GeocodingService {
  async geocodeAddress({ city, street = '', postalCode = '', country = 'España' }) {
    const apiKey = process.env.GEOAPIFY_API_KEY?.trim();

    if (!apiKey) {
      throw new AppError(
        'La geocodificación no está configurada. Añade GEOAPIFY_API_KEY al .env del backend o selecciona el punto manualmente en el mapa.',
        503,
        'GEOCODING_NOT_CONFIGURED'
      );
    }

    const query = [street, postalCode, city, country]
      .map((part) => String(part || '').trim())
      .filter(Boolean)
      .join(', ');

    if (!query) {
      throw new AppError(
        'Introduce al menos una ciudad para buscar la ubicación.',
        400,
        'GEOCODING_ADDRESS_REQUIRED'
      );
    }

    const url = new URL('https://api.geoapify.com/v1/geocode/search');
    url.searchParams.set('text', query);
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '1');
    url.searchParams.set('lang', 'es');
    url.searchParams.set('filter', 'countrycode:es');
    url.searchParams.set('apiKey', apiKey);

    let response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10000)
      });
    } catch (error) {
      throw new AppError(
        'No se pudo conectar con el servicio de geocodificación.',
        502,
        'GEOCODING_PROVIDER_UNAVAILABLE',
        { cause: error.message }
      );
    }

    if (!response.ok) {
      throw new AppError(
        'El servicio de geocodificación no ha podido procesar la dirección.',
        response.status === 429 ? 429 : 502,
        'GEOCODING_PROVIDER_ERROR'
      );
    }

    const result = await response.json();
    const match = result.results?.[0];

    if (!match || !Number.isFinite(match.lat) || !Number.isFinite(match.lon)) {
      throw new AppError(
        'No se ha encontrado esa dirección. Comprueba los datos o selecciona el punto directamente en el mapa.',
        422,
        'GEOCODING_NO_RESULTS'
      );
    }

    return {
      latitude: match.lat,
      longitude: match.lon,
      formattedAddress: match.formatted || query
    };
  }
}

module.exports = new GeocodingService();
