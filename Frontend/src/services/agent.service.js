const AGENT_API_URL = (
  import.meta.env.VITE_AGENT_API_URL || 'http://localhost:3100/api'
).replace(/\/$/, '');

async function post(path, data, { signal } = {}) {
  let response;

  try {
    response = await fetch(`${AGENT_API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      ...(signal ? { signal } : {})
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('No se pudo conectar con el asistente de ReVendia. Comprueba que su servidor esté encendido.');
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok || payload?.success === false) {
    const error = new Error(
      payload?.error?.message || `El asistente respondió con el error ${response.status}.`
    );
    error.status = response.status;
    error.code = payload?.error?.code;
    throw error;
  }

  return payload && Object.prototype.hasOwnProperty.call(payload, 'data')
    ? payload.data
    : payload;
}

function toNullableNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toSafeAttributes(attributes = {}) {
  if (!attributes || typeof attributes !== 'object' || Array.isArray(attributes)) return {};

  return Object.fromEntries(
    Object.entries(attributes)
      .filter(([, value]) => (
        value === null || ['string', 'number', 'boolean'].includes(typeof value)
      ))
      .slice(0, 40)
      .map(([key, value]) => [
        String(key).slice(0, 80),
        typeof value === 'string' ? value.slice(0, 500) : value
      ])
  );
}

function toAssistantRecommendation(product) {
  const category = product?.category;

  return {
    id: product?._id ? String(product._id) : null,
    slug: String(product?.slug || ''),
    name: String(product?.name || 'Producto sin nombre').slice(0, 180),
    description: String(product?.description || '').slice(0, 1500),
    category: typeof category === 'string' ? category : category?.name || null,
    priceFrom: toNullableNumber(product?.priceFrom),
    priceTo: toNullableNumber(product?.priceTo),
    sellerName: product?.seller?.displayName || null,
    city: product?.location?.city || null
  };
}

/**
 * Prepara los datos que la página ya ha obtenido del backend principal.
 * Solo envía al agente la información pública necesaria para conversar.
 */
export function createProductAssistantContext(product, recommendations = []) {
  const category = product?.category;
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const seller = product?.seller;
  const location = product?.location;

  const assistantProduct = {
    id: product?._id ? String(product._id) : null,
    slug: String(product?.slug || ''),
    name: String(product?.name || 'Producto sin nombre').slice(0, 180),
    description: String(product?.description || '').slice(0, 5000),
    category: category && typeof category === 'object'
      ? {
        name: category.name || null,
        slug: category.slug || null
      }
      : null,
    attributes: toSafeAttributes(product?.attributes),
    variants: variants.slice(0, 30).map((variant) => ({
      sku: variant?.sku ? String(variant.sku).slice(0, 100) : null,
      attributes: toSafeAttributes(variant?.attributes),
      price: toNullableNumber(variant?.price),
      stock: toNullableNumber(variant?.stock)
    })),
    priceFrom: toNullableNumber(product?.priceFrom),
    priceTo: toNullableNumber(product?.priceTo),
    availableVariantsCount: Number.isInteger(Number(product?.availableVariantsCount))
      ? Number(product.availableVariantsCount)
      : variants.length,
    seller: seller ? {
      displayName: seller.displayName || null,
      bio: String(seller.bio || '').slice(0, 2000),
      isVerified: Boolean(seller.isVerified)
    } : null,
    // La ubicación pública disponible actualmente en ReVendia es la ciudad.
    // No se envían direcciones privadas ni se generan coordenadas aproximadas.
    location: location ? { city: location.city || null } : null
  };

  return {
    product: assistantProduct,
    recommendations: recommendations
      .filter((item) => item?.slug && item.slug !== assistantProduct.slug)
      .slice(0, 8)
      .map(toAssistantRecommendation)
  };
}

export function generateProductSummary(context, options = {}) {
  return post('/agents/product-details/summary', context, options);
}

export function sendProductAssistantMessage({ context, message, history = [], signal }) {
  return post('/agents/product-details/chat', {
    ...context,
    message,
    history
  }, { signal });
}
