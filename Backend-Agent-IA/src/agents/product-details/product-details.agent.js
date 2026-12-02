const { createProductDetailsSystemPrompt } = require('./product-details.prompt');

function createSummaryMessages(context) {
  return [
    {
      role: 'system',
      content: createProductDetailsSystemPrompt(context)
    },
    {
      role: 'user',
      content: [
        'Prepara la presentación inicial de este producto para su página de detalle.',
        'Resume qué es y qué información importante aporta la ficha.',
        'Destaca sus características verificables y explica qué aspectos debería revisar el comprador antes de decidirse.',
        'Si hay alternativas proporcionadas, menciona brevemente qué opciones podría comparar.',
        'No uses apartados que no aporten información ni repitas datos innecesariamente.'
      ].join(' ')
    }
  ];
}

function createChatMessages({ product, recommendations = [], message, history = [] }) {
  return [
    {
      role: 'system',
      content: createProductDetailsSystemPrompt({ product, recommendations })
    },
    ...history,
    { role: 'user', content: message }
  ];
}

module.exports = {
  createSummaryMessages,
  createChatMessages
};
