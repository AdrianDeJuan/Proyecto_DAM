import { apiGet, apiPatch, apiPost } from './api';

const basePath = '/variants';
const imagePath = '/images';
const entityType = 'Variant';

function imageUrl(image) {
  return typeof image === 'string' ? image : image?.url;
}

// Las imágenes se reciben incluidas en la respuesta del backend como variant.images.
// Este método solo crea, ordena y elimina lógicamente las imágenes enviadas por el formulario.
async function saveVariantImages(variantId, imageUrls, currentImages = []) {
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
        entityId: variantId,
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

export async function getAllVariants() {
  return apiGet(basePath);
}

export async function getDeletedVariants() {
  return apiGet(`${basePath}/deleted`);
}

export async function getVariantById(id) {
  return apiGet(`${basePath}/${encodeURIComponent(id)}`);
}

export async function getVariantBySku(sku) {
  return apiGet(`${basePath}/sku/${encodeURIComponent(sku)}`);
}

export async function getVariantsByProduct(productId) {
  return apiGet(`${basePath}/product/${encodeURIComponent(productId)}`);
}

export async function getVariantFormOptions() {
  const products = await apiGet('/products');

  return {
    products: (products || []).filter((product) => (
      product.isActive !== false && !product.deletedAt
    ))
  };
}

export async function createVariant(payload) {
  const {
    imageUrls = [],
    ...variantData
  } = payload;
  const variant = await apiPost(basePath, variantData);

  try {
    await saveVariantImages(variant._id, imageUrls);
  } catch (error) {
    await apiPatch(`${basePath}/${variant._id}/soft-delete`).catch(() => null);
    throw error;
  }

  return getVariantById(variant._id);
}

export async function updateVariant(id, payload) {
  const {
    imageUrls = [],
    ...variantChanges
  } = payload;
  const currentVariant = await getVariantById(id);

  if (Object.keys(variantChanges).length) {
    await apiPatch(`${basePath}/${encodeURIComponent(id)}`, variantChanges);
  }

  await saveVariantImages(id, imageUrls, currentVariant.images || []);
  return getVariantById(id);
}

export const softDeleteVariant = (id) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`)
);

export const restoreVariant = (id) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`)
);

export const setVariantActive = (id, isActive) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/is-active`, { isActive })
);

export const changeVariantStatus = (id, status) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/change-status`, { status })
);

export async function getImageUrlsForVariant(id) {
  const variant = await getVariantById(id);

  return (variant.images || []).map(imageUrl).filter(Boolean);
}
