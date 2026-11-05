import { apiGet, apiPatch, apiPost } from './api';

const productPath = '/products';
const variantPath = '/variants';
const imagePath = '/images';

const idOf = (value) => (typeof value === 'object' && value !== null ? value._id : value);
const imageUrl = (image) => (typeof image === 'string' ? image : image?.url);

function attachRelations(products, variants, images) {
  const variantsByProduct = new Map();
  const imagesByProduct = new Map();

  variants.forEach((variant) => {
    const productId = idOf(variant.product);
    if (!productId) return;
    const current = variantsByProduct.get(String(productId)) || [];
    current.push(variant);
    variantsByProduct.set(String(productId), current);
  });

  images.forEach((image) => {
    if (image.entityType !== 'Product' || !image.entityId) return;
    const current = imagesByProduct.get(String(image.entityId)) || [];
    current.push(image);
    imagesByProduct.set(String(image.entityId), current);
  });

  return products.map((product) => ({
    ...product,
    variants: variantsByProduct.get(String(product._id)) || [],
    images: (imagesByProduct.get(String(product._id)) || []).sort((a, b) => {
      if (a.isMain !== b.isMain) return Number(b.isMain) - Number(a.isMain);
      return (a.order || 0) - (b.order || 0);
    })
  }));
}

async function getProductRelations(productId) {
  const [variants, images] = await Promise.all([
    apiGet(`${variantPath}/product/${encodeURIComponent(productId)}`),
    apiGet(`${imagePath}?entityId=${encodeURIComponent(productId)}&entityType=Product`)
  ]);
  return { variants: variants || [], images: images || [] };
}

async function getCatalogueData(productsPromise) {
  const products = await productsPromise;
  const [variantsResult, imagesResult] = await Promise.allSettled([
    apiGet(variantPath),
    apiGet(`${imagePath}?entityType=Product`)
  ]);
  const variants = variantsResult.status === 'fulfilled' && Array.isArray(variantsResult.value) ? variantsResult.value : [];
  const images = imagesResult.status === 'fulfilled' && Array.isArray(imagesResult.value) ? imagesResult.value : [];
  return attachRelations(Array.isArray(products) ? products : [], variants, images);
}

export async function getAllProducts() {
  return getCatalogueData(apiGet(productPath));
}

export async function getDeletedProducts() {
  return getCatalogueData(apiGet(`${productPath}/deleted`));
}

export async function getProductsForAdmin() {
  // La lista principal es independiente de papelera, variantes e imágenes.
  // Un endpoint auxiliar no debe impedir mostrar los productos existentes.
  const products = await apiGet(productPath);
  const [deletedResult, variantsResult, imagesResult] = await Promise.allSettled([
    apiGet(`${productPath}/deleted`),
    apiGet(variantPath),
    apiGet(`${imagePath}?entityType=Product`)
  ]);
  const deletedProducts = deletedResult.status === 'fulfilled' && Array.isArray(deletedResult.value)
    ? deletedResult.value
    : [];
  const variants = variantsResult.status === 'fulfilled' && Array.isArray(variantsResult.value)
    ? variantsResult.value
    : [];
  const images = imagesResult.status === 'fulfilled' && Array.isArray(imagesResult.value)
    ? imagesResult.value
    : [];
  const warnings = [deletedResult, variantsResult, imagesResult]
    .filter((result) => result.status === 'rejected')
    .map((result) => result.reason?.message)
    .filter(Boolean);

  return {
    products: attachRelations(Array.isArray(products) ? products : [], variants, images),
    deletedProducts: attachRelations(deletedProducts, variants, images),
    warnings
  };
}

export async function getProductById(id) {
  const product = await apiGet(`${productPath}/${encodeURIComponent(id)}`);
  const { variants, images } = await getProductRelations(id);
  return attachRelations([product], variants, images)[0];
}

export async function getProductBySlug(slug) {
  const product = await apiGet(`${productPath}/slug/${encodeURIComponent(slug)}`);
  const { variants, images } = await getProductRelations(product._id);
  return attachRelations([product], variants, images)[0];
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
      item.isActive !== false && !item.deletedAt && item.user?.isActive !== false && item.user?.status === 'active'
    )),
    locations: (locations || []).filter((item) => item.isActive !== false && !item.deletedAt)
  };
}

export async function createProduct(data) {
  const product = await apiPost(productPath, data);
  return product;
}

export async function createProductBundle({ product: productData, variant: variantData, imageUrls = [] }) {
  const { isActive = true, ...productPayload } = productData;
  let product = await apiPost(productPath, productPayload);
  let variant = null;
  const variantPayload = { ...variantData };
  delete variantPayload.sku;
  const createdImages = [];

  try {
    variant = await apiPost(variantPath, {
      ...variantPayload,
      product: product._id,
      status: productData.status === 'draft' ? 'available' : (productData.status || 'available')
    });

    for (const [index, url] of imageUrls.entries()) {
      const image = await apiPost(imagePath, {
        url,
        entityId: product._id,
        entityType: 'Product',
        isMain: index === 0,
        order: index
      });
      createdImages.push(image);
    }

    // El producto se activa/desactiva después de crear la variante: el backend
    // exige que el producto esté activo cuando se crea una variante.
    if (!isActive) {
      const activeProduct = await apiPatch(`${productPath}/${product._id}/is-active`, { isActive: false });
      product = { ...product, ...activeProduct };
    }
  } catch (error) {
    // Compensación sencilla: si falla una parte, marcamos como eliminados
    // los documentos creados en esta operación para no dejarlos en el catálogo.
    await Promise.allSettled(createdImages.map((image) => apiPatch(`${imagePath}/${image._id}/soft-delete`)));
    if (variant?._id) await Promise.allSettled([apiPatch(`${variantPath}/${variant._id}/soft-delete`)]);
    await Promise.allSettled([apiPatch(`${productPath}/${product._id}/soft-delete`)]);
    throw error;
  }

  return {
    ...product,
    variants: variant ? [variant] : [],
    images: createdImages
  };
}

export async function updateProductBundle(id, { product: productData, variant: variantData, imageUrls = [] }) {
  const current = await getProductById(id);
  const { isActive: nextProductActive, ...productChanges } = productData;
  for (const relation of ['category', 'seller', 'location']) {
    if (String(idOf(current[relation])) === String(idOf(productChanges[relation]))) {
      delete productChanges[relation];
    }
  }
  const updatedProduct = Object.keys(productChanges).length
    ? await apiPatch(`${productPath}/${encodeURIComponent(id)}`, productChanges)
    : current;
  const currentVariant = current.variants?.[0];
  const variantPayload = { ...variantData };
  delete variantPayload.sku;
  variantPayload.status = productData.status === 'draft'
    ? 'available'
    : (productData.status || current.status || 'available');

  let updatedVariant;
  if (currentVariant?._id) {
    updatedVariant = await apiPatch(`${variantPath}/${currentVariant._id}`, variantPayload);
  } else {
    updatedVariant = await apiPost(variantPath, { ...variantPayload, product: id });
  }

  const currentImages = current.images || [];
  const currentByUrl = new Map(currentImages.map((image) => [imageUrl(image), image]));
  const wantedUrls = new Set(imageUrls);
  const createdImages = [];

  try {
    for (const [index, url] of imageUrls.entries()) {
      const existing = currentByUrl.get(url);
      const imageData = { isMain: index === 0, order: index };
      if (existing) {
        if (existing.isMain !== imageData.isMain || existing.order !== imageData.order) {
          await apiPatch(`${imagePath}/${existing._id}`, imageData);
        }
        continue;
      }

      const image = await apiPost(imagePath, {
        url,
        entityId: id,
        entityType: 'Product',
        ...imageData
      });
      createdImages.push(image);
    }
  } catch (error) {
    await Promise.allSettled(createdImages.map((image) => apiPatch(`${imagePath}/${image._id}/soft-delete`)));
    throw error;
  }

  const removedImages = currentImages.filter((image) => !wantedUrls.has(imageUrl(image)));
  await Promise.all(removedImages.map((image) => apiPatch(`${imagePath}/${image._id}/soft-delete`)));

  if (typeof nextProductActive === 'boolean' && nextProductActive !== current.isActive) {
    await apiPatch(`${productPath}/${id}/is-active`, { isActive: nextProductActive });
  }

  return getProductById(id).catch(() => ({
    ...updatedProduct,
    variants: [updatedVariant],
    images: [...currentImages.filter((image) => wantedUrls.has(imageUrl(image))), ...createdImages]
  }));
}

export async function updateProduct(id, data) {
  return apiPatch(`${productPath}/${encodeURIComponent(id)}`, data);
}

export async function softDeleteProduct(id) {
  return apiPatch(`${productPath}/${encodeURIComponent(id)}/soft-delete`);
}

export async function restoreDeletedProduct(id) {
  return apiPatch(`${productPath}/${encodeURIComponent(id)}/restore-delete`);
}

export async function updateProductIsActive(id, isActive) {
  return apiPatch(`${productPath}/${encodeURIComponent(id)}/is-active`, { isActive });
}

export async function changeProductStatus(id, status) {
  return apiPatch(`${productPath}/${encodeURIComponent(id)}/change-status`, { status });
}

export async function getVariantBySku(sku) {
  return apiGet(`${variantPath}/sku/${encodeURIComponent(sku)}`);
}

export async function getImageUrlsForProduct(id) {
  const images = await apiGet(`${imagePath}?entityId=${encodeURIComponent(id)}&entityType=Product`);
  return (images || []).map(imageUrl).filter(Boolean);
}
