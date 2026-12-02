import { useState } from 'react';
import useProductAssistant from '../../../hooks/useProductAssistant.js';
import ProductCard from './ProductCard.jsx';

export default function ProductAssistant({ product }) {
  const [draft, setDraft] = useState('');
  const {
    summary,
    summaryLoading,
    summaryError,
    retrySummary,
    recommendations,
    messages,
    sending,
    chatError,
    sendMessage,
    ready
  } = useProductAssistant(product);

  async function handleSubmit(event) {
    event.preventDefault();
    const sent = await sendMessage(draft);
    if (sent) setDraft('');
  }

  return (
    <section className="shop-agent-panel" aria-labelledby="shop-agent-title">
      <header className="shop-agent-heading">
        <span className="shop-panel-eyebrow">Asistente de ReVendia</span>
        <h2 id="shop-agent-title">Conoce mejor este producto</h2>
        <p>Un asistente puede ayudarte a entender la ficha y resolver dudas usando la información disponible.</p>
      </header>

      <section className="shop-agent-summary" aria-labelledby="shop-agent-summary-title">
        <h3 id="shop-agent-summary-title">Resumen del producto</h3>
        {summaryLoading && (
          <p className="shop-agent-muted" role="status">Preparando el resumen…</p>
        )}
        {!summaryLoading && summary && <p className="shop-agent-summary-text">{summary}</p>}
        {!summaryLoading && summaryError && (
          <div className="shop-agent-error" role="alert">
            <span>{summaryError}</span>
            <button type="button" onClick={retrySummary}>Reintentar</button>
          </div>
        )}
      </section>

      {recommendations.length > 0 && (
        <section className="shop-agent-recommendations" aria-labelledby="shop-agent-recommendations-title">
          <div className="shop-agent-section-heading">
            <h3 id="shop-agent-recommendations-title">Productos que puedes comparar</h3>
            <span>De la misma categoría</span>
          </div>
          <div className="shop-agent-recommendation-grid">
            {recommendations.map((item) => (
              <ProductCard key={item._id || item.slug} product={item} />
            ))}
          </div>
        </section>
      )}

      <section className="shop-agent-chat" aria-labelledby="shop-agent-chat-title">
        <div className="shop-agent-section-heading">
          <div>
            <h3 id="shop-agent-chat-title">Pregunta al asistente</h3>
            <p>Por ejemplo: «¿Qué debería revisar antes de comprarlo?»</p>
          </div>
        </div>

        <div className="shop-agent-messages" aria-live="polite" aria-relevant="additions">
          {messages.length === 0 && (
            <p className="shop-agent-empty-chat">
              {ready
                ? 'Puedes preguntarme sobre las características, variantes o alternativas de este producto.'
                : 'El asistente estará disponible cuando se prepare la información del producto.'}
            </p>
          )}
          {messages.map((item, index) => (
            <article
              key={`${item.role}-${index}`}
              className={`shop-agent-message is-${item.role}`}
            >
              <strong>{item.role === 'user' ? 'Tú' : 'Asistente'}</strong>
              <p>{item.content}</p>
            </article>
          ))}
          {sending && <p className="shop-agent-muted" role="status">El asistente está escribiendo…</p>}
        </div>

        {chatError && <p className="shop-agent-error-text" role="alert">{chatError}</p>}

        <form className="shop-agent-chat-form" onSubmit={handleSubmit}>
          <input
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Escribe tu pregunta…"
            maxLength={1200}
            disabled={!ready || sending}
            aria-label="Pregunta para el asistente"
          />
          <button type="submit" disabled={!ready || sending || !draft.trim()}>
            {sending ? 'Enviando…' : 'Enviar'}
          </button>
        </form>
      </section>
    </section>
  );
}
