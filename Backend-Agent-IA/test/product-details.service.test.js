const test = require('node:test');
const assert = require('node:assert/strict');
const ProductDetailsService = require('../src/services/product-details.service');

const context = {
  product: {
    id: 'product-1',
    slug: 'bicicleta-urbana',
    name: 'Bicicleta urbana',
    description: 'Bicicleta de segunda mano para desplazamientos urbanos.',
    category: { name: 'Bicicletas', slug: 'bicicletas' },
    attributes: { material: 'Aluminio' },
    variants: [{ sku: 'BICI-M', price: 120, stock: 1, attributes: { talla: 'M' } }],
    priceFrom: 120,
    priceTo: 120,
    availableVariantsCount: 1,
    seller: { displayName: 'Vendedor de prueba', bio: '', isVerified: false },
    location: { city: 'Valencia' }
  },
  recommendations: [{
    id: 'product-2',
    slug: 'bicicleta-trekking',
    name: 'Bicicleta trekking',
    description: 'Bicicleta para rutas.',
    category: 'Bicicletas',
    priceFrom: 200,
    priceTo: 200,
    sellerName: 'Otro vendedor',
    city: 'Torrent'
  }]
};

function completion(content, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return status >= 200 && status < 300
        ? { choices: [{ message: { role: 'assistant', content } }] }
        : { error: { message: 'provider error' } };
    }
  };
}

test('createSummary envía a Groq el contexto proporcionado por el frontend', async () => {
  let groqRequest;
  const service = new ProductDetailsService({
    groqApiKey: 'test-key',
    fetchImpl: async (url, options) => {
      assert.equal(String(url), 'https://api.groq.com/openai/v1/chat/completions');
      assert.equal(options.headers.Authorization, 'Bearer test-key');
      groqRequest = JSON.parse(options.body);
      return completion('Una bicicleta urbana de aluminio para desplazamientos por la ciudad.');
    }
  });

  const result = await service.createSummary(context);

  assert.match(result.summary, /bicicleta urbana/i);
  assert.equal(result.recommendations[0].slug, 'bicicleta-trekking');
  assert.equal(groqRequest.model, 'openai/gpt-oss-20b');
  assert.match(groqRequest.messages[0].content, /Bicicleta urbana/);
  assert.match(groqRequest.messages[0].content, /Bicicleta trekking/);
});

test('chat envía al modelo el producto, recomendaciones e historial del frontend', async () => {
  let groqRequest;
  const service = new ProductDetailsService({
    groqApiKey: 'test-key',
    fetchImpl: async (_url, options) => {
      groqRequest = JSON.parse(options.body);
      return completion('Puedes revisar el ajuste de la talla y el estado de los frenos.');
    }
  });

  const result = await service.chat({
    ...context,
    message: '¿Qué debería revisar antes de comprarla?',
    history: [{ role: 'user', content: 'Estoy buscando una bicicleta.' }]
  });

  assert.match(result.reply, /frenos/i);
  assert.equal(groqRequest.messages[1].role, 'user');
  assert.equal(groqRequest.messages.at(-1).content, '¿Qué debería revisar antes de comprarla?');
  assert.match(groqRequest.messages[0].content, /Valencia/);
});

test('el servicio limita el historial antes de enviarlo a Groq', async () => {
  let groqRequest;
  const service = new ProductDetailsService({
    groqApiKey: 'test-key',
    maxHistoryMessages: 2,
    fetchImpl: async (_url, options) => {
      groqRequest = JSON.parse(options.body);
      return completion('Respuesta de prueba.');
    }
  });

  await service.chat({
    ...context,
    message: 'Una pregunta',
    history: [
      { role: 'user', content: 'Mensaje uno' },
      { role: 'assistant', content: 'Respuesta uno' },
      { role: 'user', content: 'Mensaje dos' }
    ]
  });

  assert.equal(groqRequest.messages.length, 4);
  assert.equal(groqRequest.messages[1].content, 'Respuesta uno');
  assert.equal(groqRequest.messages[2].content, 'Mensaje dos');
});

test('el servicio informa si no se ha configurado la clave Groq', async () => {
  const service = new ProductDetailsService({
    groqApiKey: '',
    fetchImpl: async () => {
      throw new Error('No debería realizarse la petición');
    }
  });

  await assert.rejects(
    service.createSummary(context),
    (error) => error.code === 'GROQ_API_KEY_MISSING'
  );
});
