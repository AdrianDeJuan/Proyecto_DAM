import { apiGet, apiPatch, apiPost } from './api';

const basePath = '/locations';
const imagePath = '/images';
const entityType = 'Location';

function imageUrl(image) {
  return typeof image === 'string' ? image : image?.url;
}

// Las imágenes se reciben incluidas en la respuesta del backend como location.images.
// Este método solo crea, ordena y elimina lógicamente las imágenes del formulario.
async function saveLocationImages(locationId, imageUrls, currentImages = []) {
  const urls = [...new Set((imageUrls || []).map((url) => url.trim()).filter(Boolean))];
  const existingByUrl = new Map(currentImages.map((image) => [imageUrl(image), image]));
  const createdImages = [];

  try {
    for (const [index, url] of urls.entries()) {
      const imageData = {
        isMain: index === 0,
        order: index
      };
      const existingImage = existingByUrl.get(url);

      if (existingImage) {
        await apiPatch(`${imagePath}/${existingImage._id}`, imageData);
        existingByUrl.delete(url);
        continue;
      }

      const createdImage = await apiPost(imagePath, {
        url,
        entityId: locationId,
        entityType,
        ...imageData
      });

      createdImages.push(createdImage);
    }
  } catch (error) {
    await Promise.allSettled(
      createdImages.map((image) => apiPatch(`${imagePath}/${image._id}/soft-delete`))
    );
    throw error;
  }

  await Promise.all(
    [...existingByUrl.values()].map((image) => (
      apiPatch(`${imagePath}/${image._id}/soft-delete`)
    ))
  );
}

export async function geocodeLocation(address) {
  return apiPost(`${basePath}/geocode`, address);
}

export async function getAllLocations() {
  return apiGet(basePath);
}

export async function getDeletedLocations() {
  return apiGet(`${basePath}/deleted`);
}

export async function getLocationById(id) {
  return apiGet(`${basePath}/${encodeURIComponent(id)}`);
}

export async function createLocation(payload) {
  const {
    imageUrls = [],
    ...locationData
  } = payload;
  const location = await apiPost(basePath, locationData);

  try {
    await saveLocationImages(location._id, imageUrls);
  } catch (error) {
    await apiPatch(`${basePath}/${location._id}/soft-delete`).catch(() => null);
    throw error;
  }

  return getLocationById(location._id);
}

export async function updateLocation(id, payload) {
  const {
    imageUrls = [],
    ...locationChanges
  } = payload;
  const currentLocation = await getLocationById(id);

  if (Object.keys(locationChanges).length) {
    await apiPatch(`${basePath}/${encodeURIComponent(id)}`, locationChanges);
  }

  await saveLocationImages(id, imageUrls, currentLocation.images || []);
  return getLocationById(id);
}

export const softDeleteLocation = (id) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`)
);

export const restoreLocation = (id) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`)
);

export const setLocationActive = (id, isActive) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/is-active`, { isActive })
);
