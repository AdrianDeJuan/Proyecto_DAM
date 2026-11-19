import { apiGet, apiPatch, apiPost } from './api';
import {
  createVariant,
  getAllVariants,
  getVariantBySku,
  getVariantsByProduct,
  softDeleteVariant,
  updateVariant
} from './variant.service';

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

  return {
    ...product,
    seller: normalizeSellerUser(product.seller)
  };
}

function attachProductRelations(products, variants) {
  const variantsByProduct = new Map();

  (variants || []).forEach((variant) => {
    const productId = idOf(variant.product);

    if (!productId) return;

    const currentVariants = variantsByProduct.get(String(productId)) || [];

    currentVariants.push(variant);
    variantsByProduct.set(String(productId), currentVariants);
  });

  return (products || []).map((product) => ({
    ...normalizeProduct(product),
    variants: variantsByProduct.get(String(product._id)) || []
  }));
}

// La lectura de imágenes la realiza el backend y devuelve product.images.
// Este método solo crea, ordena y elimina lógicamente las imágenes enviadas por el formulario.
async function saveProductImages(productId, imageUrls, currentImages = []) {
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
    [...existingByUrl.values()].map((image) => (
      apiPatch(`${imagePath}/${image._id}/soft-delete`)
    ))
  );
}

async function getProductRelations(productId) {
  const variants = await getVariantsByProduct(productId);

  return {
    variants: variants || []
  };
}

async function getCatalogueData(productsPromise) {
  const products = await productsPromise;
  const variantsResult = await Promise.allSettled([
    getAllVariants()
  ]);

  const variants = variantsResult[0].status === 'fulfilled' && Array.isArray(variantsResult[0].value)
    ? variantsResult[0].value
    : [];

  return attachProductRelations(
    Array.isArray(products) ? products : [],
    variants
  );
}

export async function getAllProducts() {
  return getCatalogueData(apiGet(basePath));
}

export async function getDeletedProducts() {
  return getCatalogueData(apiGet(`${basePath}/deleted`));
}

export async function getProductsForAdmin() {
  const products = await apiGet(basePath);
  const [deletedResult, variantsResult] = await Promise.allSettled([
    apiGet(`${basePath}/deleted`),
    getAllVariants()
  ]);

  const deletedProducts = deletedResult.status === 'fulfilled' && Array.isArray(deletedResult.value)
    ? deletedResult.value
    : [];
  const variants = variantsResult.status === 'fulfilled' && Array.isArray(variantsResult.value)
    ? variantsResult.value
    : [];
  const warnings = [deletedResult, variantsResult]
    .filter((result) => result.status === 'rejected')
    .map((result) => result.reason?.message)
    .filter(Boolean);

  return {
    products: attachProductRelations(
      Array.isArray(products) ? products : [],
      variants
    ),
    deletedProducts: attachProductRelations(deletedProducts, variants),
    warnings
  };
}

export async function getProductById(id) {
  const product = await apiGet(`${basePath}/${encodeURIComponent(id)}`);
  const { variants } = await getProductRelations(id);

  return {
    ...normalizeProduct(product),
    variants
  };
}

export async function getProductBySlug(slug) {
  const product = await apiGet(`${basePath}/slug/${encodeURIComponent(slug)}`);
  const { variants } = await getProductRelations(product._id);

  return {
    ...normalizeProduct(product),
    variants
  };
}

export async function getFormOptions() {
  const [categories, sellers, locations] = await Promise.all([
    apiGet('/categories'),
    apiGet('/sellers'),
    apiGet('/locations')
  ]);

  return {
    categories: (categories || []).filter((item) => (
      item.isActive !== false && !item.deletedAt
    )),
    sellers: (sellers || []).filter((item) => (
      item.isActive !== false &&
      !item.deletedAt &&
      item.user?.isActive !== false &&
      (item.user?.status == null || item.user.status === 'active')
    )).map(normalizeSellerUser),
    locations: (locations || []).filter((item) => (
      item.isActive !== false && !item.deletedAt
    ))
  };
}

export async function createProduct(data) {
  return apiPost(basePath, data);
}

export async function createProductBundle({
  product: productData,
  variant: variantData,
  productImageUrls = [],
  variantImageUrls = [],
  imageUrls = []
}) {
  const {
    isActive = true,
    ...productPayload
  } = productData;
  let product = await apiPost(basePath, productPayload);
  let variant = null;

  try {
    variant = await createVariant({
      ...variantData,
      product: product._id,
      status: productData.status === 'draft'
        ? 'available'
        : (productData.status || 'available'),
      imageUrls: variantImageUrls
    });

    await saveProductImages(
      product._id,
      productImageUrls.length ? productImageUrls : imageUrls
    );

    // El producto se activa/desactiva después de crear la variante:
    // el backend exige que el producto esté activo al crear una variante.
    if (!isActive) {
      const activeProduct = await apiPatch(
        `${basePath}/${product._id}/is-active`,
        { isActive: false }
      );
      product = {
        ...product,
        ...activeProduct
      };
    }
  } catch (error) {
    if (variant?._id) {
      await Promise.allSettled([softDeleteVariant(variant._id)]);
    }

    await Promise.allSettled([
      apiPatch(`${basePath}/${product._id}/soft-delete`)
    ]);
    throw error;
  }

  return getProductById(product._id);
}

export async function updateProductBundle(id, {
  product: productData,
  variant: variantData,
  productImageUrls,
  variantImageUrls,
  imageUrls
}) {
  const current = await getProductById(id);
  const {
    isActive: nextProductActive,
    ...productChanges
  } = productData;

  for (const relation of ['category', 'seller', 'location']) {
    if (
      String(idOf(current[relation])) ===
      String(idOf(productChanges[relation]))
    ) {
      delete productChanges[relation];
    }
  }

  if (Object.keys(productChanges).length) {
    await apiPatch(`${basePath}/${encodeURIComponent(id)}`, productChanges);
  }

  const currentVariant = current.variants?.[0];
  const nextVariantImages = variantImageUrls ?? (
    currentVariant?.images || []
  ).map(imageUrl).filter(Boolean);
  const nextProductImages = productImageUrls ?? imageUrls ?? (
    current.images || []
  ).map(imageUrl).filter(Boolean);
  const variantPayload = {
    ...variantData,
    imageUrls: nextVariantImages,
    status: productData.status === 'draft'
      ? 'available'
      : (productData.status || current.status || 'available')
  };

  delete variantPayload.sku;

  if (currentVariant?._id) {
    await updateVariant(currentVariant._id, variantPayload);
  } else {
    await createVariant({
      ...variantPayload,
      product: id
    });
  }

  await saveProductImages(id, nextProductImages, current.images || []);

  if (
    typeof nextProductActive === 'boolean' &&
    nextProductActive !== current.isActive
  ) {
    await apiPatch(`${basePath}/${id}/is-active`, {
      isActive: nextProductActive
    });
  }

  return getProductById(id);
}

export async function updateProduct(id, data) {
  return apiPatch(`${basePath}/${encodeURIComponent(id)}`, data);
}

export const softDeleteProduct = (id) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/soft-delete`)
);

export const restoreDeletedProduct = (id) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/restore-delete`)
);

export const updateProductIsActive = (id, isActive) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/is-active`, { isActive })
);

export const changeProductStatus = (id, status) => (
  apiPatch(`${basePath}/${encodeURIComponent(id)}/change-status`, { status })
);

export { getVariantBySku };

export async function getImageUrlsForProduct(id) {
  const product = await getProductById(id);

  return (product.images || []).map(imageUrl).filter(Boolean);
}
