import { apiGet, apiPatch, apiPost } from './api';

const basePath = '/products';
const imagePath = '/images';
const entityType = 'Product';

const idOf = (value) => (
  typeof value === 'object' && value !== null ? value._id : value
);

function imageUrl(image) {
  return typeof image === 'string' ? image : image?.url;
}

function normalizeSellerUser(seller) {
  if (!seller?.user) return seller;
  const profile = seller.user.profile || {};
  return {
    ...seller,
    user: {
      ...seller.user,
      name: profile.name || '',
      phone: profile.phone || '',
      location: profile.location || null
    }
  };
}

function normalizeProduct(product) {
  if (!product) return product;
  return { ...product, seller: normalizeSellerUser(product.seller) };
}

async function saveProductImages(productId, imageUrls, currentImages = []) {
  const urls = [...new Set((imageUrls || []).map((url) => url.trim()).filter(Boolean))];
  const existingByUrl = new Map(currentImages.map((image) => [imageUrl(image), image]));
  const createdImages = [];

  try {
    for (const [index, url] of urls.entries()) {
      const imageData = { isMain: index === 0, order: index };
      const existingImage = existingByUrl.get(url);

      if (existingImage) {
        await apiPatch(`${imagePath}/${existingImage._id}`, imageData);
        existingByUrl.delete(url);
        continue;
      }

      const createdImage = await apiPost(imagePath, {
        url,
        entityId: productId,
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
    [...existingByUrl.values()].map((image) => apiPatch(`${imagePath}/${image._id}/soft-delete`))
  );
}

export async function getAllProducts() {
  const products = await apiGet(basePath);
  return (products || []).map(normalizeProduct);
}

export async function getDeletedProducts() {
  const products = await apiGet(`${basePath}/deleted`);
  return (products || []).map(normalizeProduct);
}

export async function getProductsForAdmin() {
  const [productsResult, deletedResult] = await Promise.allSettled([
    getAllProducts(),
    getDeletedProducts()
  ]);

  if (productsResult.status === 'rejected') throw productsResult.reason;
  return {
    products: productsResult.value || [],
    deletedProducts: deletedResult.status === 'fulfilled' ? deletedResult.value : [],
    warnings: deletedResult.status === 'rejected' ? [deletedResult.reason?.message || 'No se pudo cargar la papelera.'] : []
  };
}

export async function getProductById(id) {
  return normalizeProduct(await apiGet(`${basePath}/${encodeURIComponent(id)}`));
}

export async function getProductBySlug(slug) {
  return normalizeProduct(await apiGet(`${basePath}/slug/${encodeURIComponent(slug)}`));
}

export async function getFormOptions() {
  const [categories, sellers, locations] = await Promise.all([
    apiGet('/categories'),
    apiGet('/sellers'),
    apiGet('/locations')
  ]);

  return {
    categories: (categories || []).filter((item) => item.isActive !== false && !item.deletedAt),
    sellers: (sellers || []).filter((item) => (
      item.isActive !== false &&
      !item.deletedAt &&
      item.user?.isActive !== false &&
      (item.user?.status == null || item.user.status === 'active')
    )).map(normalizeSellerUser),
    locations: (locations || []).filter((item) => item.isActive !== false && !item.deletedAt)
  };
}

export async function createProduct({ productData, imageUrls = [] }) {
  const { isActive = true, ...productPayload } = productData;
  const product = await apiPost(basePath, productPayload);

  try {
    await saveProductImages(product._id, imageUrls);
    if (!isActive) {
      await apiPatch(`${basePath}/${product._id}/is-active`, { isActive: false });
    }
  } catch (error) {
    await apiPatch(`${basePath}/${product._id}/soft-delete`).catch(() => null);
    throw error;
  }

  return getProductById(product._id);
}

export async function updateProduct(id, { productData, imageUrls }) {
  const current = await getProductById(id);
  const { isActive: nextProductActive, ...productChanges } = productData;

  for (const relation of ['category', 'seller', 'location']) {
    if (
      Object.prototype.hasOwnProperty.call(productChanges, relation) &&
      String(idOf(current[relation])) === String(idOf(productChanges[relation]))
    ) {
      delete productChanges[relation];
    }
  }

  if (Object.keys(productChanges).length) {
    await apiPatch(`${basePath}/${encodeURIComponent(id)}`, productChanges);
  }

  if (imageUrls !== undefined) {
    await saveProductImages(id, imageUrls, current.images || []);
  }

  if (typeof nextProductActive === 'boolean' && nextProductActive !== current.isActive) {
    await apiPatch(`${basePath}/${encodeURIComponent(id)}/is-active`, { isActive: nextProductActive });
  }

  return getProductById(id);
}

export const softDeleteProduct = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`);
export const restoreDeletedProduct = (id) => apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`);
export const updateProductIsActive = (id, isActive) => apiPatch(`${basePath}/${encodeURIComponent(id)}/is-active`, { isActive });
export const changeProductStatus = (id, status) => apiPatch(`${basePath}/${encodeURIComponent(id)}/change-status`, { status });

export async function getImageUrlsForProduct(id) {
  const product = await getProductById(id);
  return (product.images || []).map(imageUrl).filter(Boolean);
}
