import { apiGet, apiPatch, apiPost } from './api';

const basePath = '/categories';
const imagePath = '/images';
const entityType = 'Category';

function imageUrl(image) {
  return typeof image === 'string' ? image : image?.url;
}

// Las imágenes se reciben incluidas en la respuesta del backend como category.images.
// Este método solo crea, ordena y elimina lógicamente las imágenes del formulario.
async function saveCategoryImages(categoryId, imageUrls, currentImages = []) {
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
        entityId: categoryId,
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

export async function getAllCategories() {
  return apiGet(basePath);
}

export async function getDeletedCategories() {
  return apiGet(`${basePath}/deleted`);
}

export async function getCategoryById(id) {
  return apiGet(`${basePath}/${encodeURIComponent(id)}`);
}

export async function getCategoryBySlug(slug) {
  return apiGet(`${basePath}/slug/${encodeURIComponent(slug)}`);
}

export async function createCategory(payload) {
  const {
    imageUrls = [],
    ...categoryData
  } = payload;
  const category = await apiPost(basePath, categoryData);

  try {
    await saveCategoryImages(category._id, imageUrls);
  } catch (error) {
    await apiPatch(`${basePath}/${category._id}/soft-delete`).catch(() => null);
    throw error;
  }

  return getCategoryById(category._id);
}

export async function updateCategory(id, payload) {
  const {
    imageUrls = [],
    ...categoryChanges
  } = payload;
  const currentCategory = await getCategoryById(id);

  if (Object.keys(categoryChanges).length) {
    await apiPatch(`${basePath}/${encodeURIComponent(id)}`, categoryChanges);
  }

  await saveCategoryImages(id, imageUrls, currentCategory.images || []);
  return getCategoryById(id);
}

export const softDeleteCategory = (id) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`)
);

export const restoreCategory = (id) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`)
);

export const setCategoryActive = (id, isActive) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/is-active`, { isActive })
);
