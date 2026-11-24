import { useEffect, useState } from 'react';

export default function EntityCard({
  imageUrl = '',
  imageAlt = '',
  eyebrow = '',
  title,
  description = '',
  details = [],
  footer = null,
  className = ''
}) {
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const hasImage = Boolean(imageUrl) && !imageUnavailable;

  useEffect(() => {
    setImageUnavailable(false);
  }, [imageUrl]);

  const initial = String(title || 'R').trim().charAt(0).toLocaleUpperCase('es-ES');

  return (
    <article className={`card entity-card ${className}`.trim()}>
      <div className={`entity-card-media${hasImage ? '' : ' is-placeholder'}`}>
        {hasImage ? (
          <img
            src={imageUrl}
            alt={imageAlt || title || 'Imagen'}
            loading="lazy"
            onError={() => setImageUnavailable(true)}
          />
        ) : (
          <div className="entity-card-placeholder" aria-label="Imagen no disponible">
            <span>{initial || 'R'}</span>
            <small>Imagen no disponible</small>
          </div>
        )}
      </div>

      <div className="entity-card-content">
        {eyebrow && <span className="entity-card-eyebrow">{eyebrow}</span>}
        <h3>{title || 'Sin nombre'}</h3>
        {description && <p className="entity-card-description">{description}</p>}

        {details.length > 0 && (
          <dl className="entity-card-details">
            {details.map((detail) => (
              <div key={detail.label}>
                <dt>{detail.label}</dt>
                <dd>{detail.value || '—'}</dd>
              </div>
            ))}
          </dl>
        )}

        {footer && <div className="entity-card-footer">{footer}</div>}
      </div>
    </article>
  );
}
