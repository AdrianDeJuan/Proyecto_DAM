const AppError = require('../utils/app-error');
const {
  createSummaryMessages,
  createChatMessages
} = require('../agents/product-details/product-details.agent');

class ProductDetailsService {
  constructor({
    groqApiKey = process.env.GROQ_API_KEY,
    groqModel = process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
    groqBaseUrl = process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1',
    groqTimeoutMs = Number(process.env.GROQ_TIMEOUT_MS) || 30000,
    maxHistoryMessages = Number(process.env.MAX_HISTORY_MESSAGES) || 12,
    fetchImpl = global.fetch
  } = {}) {
    this.groqApiKey = groqApiKey;
    this.groqModel = groqModel;
    this.groqBaseUrl = groqBaseUrl.replace(/\/$/, '');
    this.groqTimeoutMs = groqTimeoutMs;
    this.maxHistoryMessages = maxHistoryMessages;
    this.fetch = fetchImpl;
  }

  async #createGroqCompletion(messages, maxCompletionTokens = 900) {
    if (!this.groqApiKey) {
      throw new AppError(
        'Falta configurar GROQ_API_KEY en el archivo .env del backend de agentes.',
        500,
        'GROQ_API_KEY_MISSING'
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.groqTimeoutMs);

    try {
      const response = await this.fetch(`${this.groqBaseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.groqApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: this.groqModel,
          messages,
          max_completion_tokens: maxCompletionTokens
        }),
        signal: controller.signal
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const providerMessage = payload?.error?.message;
        throw new AppError(
          providerMessage
            ? `Groq no pudo generar la respuesta: ${providerMessage}`
            : `Groq respondió con HTTP ${response.status}.`,
          502,
          'GROQ_API_ERROR'
        );
      }

      const content = payload?.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || !content.trim()) {
        throw new AppError('Groq devolvió una respuesta vacía.', 502, 'GROQ_EMPTY_RESPONSE');
      }

      return content.trim();
    } catch (error) {
      if (error instanceof AppError) throw error;

      if (error.name === 'AbortError') {
        throw new AppError('La petición a Groq ha superado el tiempo máximo.', 504, 'GROQ_TIMEOUT');
      }

      throw new AppError('No se pudo conectar con Groq.', 502, 'GROQ_CONNECTION_ERROR');
    } finally {
      clearTimeout(timeout);
    }
  }

  async createSummary({ product, recommendations = [] }) {
    const summary = await this.#createGroqCompletion(
      createSummaryMessages({ product, recommendations }),
      800
    );

    return {
      summary,
      recommendations
    };
  }

  async chat({ product, recommendations = [], message, history = [] }) {
    const safeHistory = history
      .slice(-this.maxHistoryMessages)
      .filter((item) => ['user', 'assistant'].includes(item.role))
      .map((item) => ({
        role: item.role,
        content: String(item.content).slice(0, 2500)
      }));

    const reply = await this.#createGroqCompletion(
      createChatMessages({
        product,
        recommendations,
        message,
        history: safeHistory
      }),
      1000
    );

    return { reply };
  }
}

module.exports = ProductDetailsService;
