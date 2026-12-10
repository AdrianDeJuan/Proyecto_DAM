const APPROXIMATION_RADIUS_METERS = 500;

// Desplaza el centro público entre 80 y 250 metros para no revelar el punto exacto.
function createPublicCoordinates(latitude, longitude) {
  const distance = 80 + Math.random() * 170;
  const angle = Math.random() * Math.PI * 2;
  const latitudeRadians = latitude * (Math.PI / 180);
  const metersPerDegreeLatitude = 111320;
  const metersPerDegreeLongitude = Math.max(
    1,
    111320 * Math.cos(latitudeRadians)
  );

  const latitudeOffset = (distance * Math.cos(angle)) / metersPerDegreeLatitude;
  const longitudeOffset = (distance * Math.sin(angle)) / metersPerDegreeLongitude;

  return {
    publicLatitude: Number((latitude + latitudeOffset).toFixed(6)),
    publicLongitude: Number((longitude + longitudeOffset).toFixed(6)),
    approximationRadiusMeters: APPROXIMATION_RADIUS_METERS
  };
}

module.exports = {
  APPROXIMATION_RADIUS_METERS,
  createPublicCoordinates
};
