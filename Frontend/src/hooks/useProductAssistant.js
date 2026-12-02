import { useCallback, useEffect, useState } from 'react';
import * as agentService from '../services/agent.service';
import * as shopService from '../services/shop.service';

function isAbortError(error) {
  return error?.name === 'AbortError' || error?.name === 'CanceledError';
}

export default function useProductAssistant(product) {
  const [context, setContext] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [summary, setSummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(Boolean(product));
  const [summaryError, setSummaryError] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    setContext(null);
    setRecommendations([]);
    setSummary('');
    setSummaryError('');
    setMessages([]);
    setChatError('');

    if (!product?.slug) {
      setSummaryLoading(false);
      return () => controller.abort();
    }

    async function loadAssistant() {
      setSummaryLoading(true);

      let catalogProducts = [];
      try {
        const filters = product.category?.slug
          ? { category: product.category.slug }
          : { search: product.name };

        const result = await shopService.getShopProducts({
          ...filters,
          page: 1,
          limit: 10,
          sort: 'newest'
        }, { signal: controller.signal });

        catalogProducts = result.data.filter((item) => item.slug !== product.slug).slice(0, 4);
      } catch (error) {
        if (controller.signal.aborted || isAbortError(error)) return;
        // El resumen y el chat deben seguir disponibles aunque falle la búsqueda de alternativas.
        catalogProducts = [];
      }

      if (controller.signal.aborted) return;

      const nextContext = agentService.createProductAssistantContext(product, catalogProducts);
      setContext(nextContext);
      setRecommendations(catalogProducts);

      try {
        const result = await agentService.generateProductSummary(nextContext, {
          signal: controller.signal
        });
        if (!controller.signal.aborted) {
          setSummary(result?.summary || 'No se ha podido generar el resumen del producto.');
        }
      } catch (error) {
        if (!controller.signal.aborted && !isAbortError(error)) {
          setSummaryError(error.message || 'No se pudo generar el resumen del producto.');
        }
      } finally {
        if (!controller.signal.aborted) setSummaryLoading(false);
      }
    }

    loadAssistant();
    return () => controller.abort();
  }, [product]);

  const retrySummary = useCallback(async () => {
    if (!context) return;

    setSummaryLoading(true);
    setSummaryError('');
    try {
      const result = await agentService.generateProductSummary(context);
      setSummary(result?.summary || 'No se ha podido generar el resumen del producto.');
    } catch (error) {
      setSummaryError(error.message || 'No se pudo generar el resumen del producto.');
    } finally {
      setSummaryLoading(false);
    }
  }, [context]);

  const sendMessage = useCallback(async (rawMessage) => {
    const message = String(rawMessage || '').trim();
    if (!context || !message || sending) return false;

    setSending(true);
    setChatError('');

    const history = messages.slice(-12).map(({ role, content }) => ({ role, content }));

    try {
      const result = await agentService.sendProductAssistantMessage({
        context,
        message,
        history
      });

      setMessages((current) => [
        ...current,
        { role: 'user', content: message },
        {
          role: 'assistant',
          content: result?.reply || 'No he podido preparar una respuesta.'
        }
      ]);
      return true;
    } catch (error) {
      setChatError(error.message || 'No se pudo enviar el mensaje.');
      return false;
    } finally {
      setSending(false);
    }
  }, [context, messages, sending]);

  return {
    summary,
    summaryLoading,
    summaryError,
    retrySummary,
    recommendations,
    messages,
    sending,
    chatError,
    sendMessage,
    ready: Boolean(context)
  };
}
