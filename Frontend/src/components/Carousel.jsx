import { Children, useCallback, useEffect, useRef, useState } from 'react';

export default function Carousel({
  id,
  title,
  description,
  children,
  emptyMessage = 'Todavía no hay elementos para mostrar.',
  ariaLabel
}) {
  const trackRef = useRef(null);
  const items = Children.toArray(children);
  const [canScroll, setCanScroll] = useState(false);
  const [canScrollBack, setCanScrollBack] = useState(false);
  const [canScrollForward, setCanScrollForward] = useState(false);

  const updateScrollState = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const maxScroll = track.scrollWidth - track.clientWidth;
    setCanScroll(maxScroll > 2);
    setCanScrollBack(track.scrollLeft > 2);
    setCanScrollForward(track.scrollLeft < maxScroll - 2);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    updateScrollState();
    track.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);

    return () => {
      track.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [items.length, updateScrollState]);

  function scroll(direction) {
    const track = trackRef.current;
    if (!track) return;

    track.scrollBy({
      left: direction * track.clientWidth * 0.82,
      behavior: 'smooth'
    });
  }

  return (
    <section
      id={id}
      className="shop-carousel-section"
      aria-label={ariaLabel || title}
    >
      <div className="shop-section-heading">
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>

        {canScroll && (
          <div className="shop-carousel-controls">
            <button
              type="button"
              className="shop-carousel-arrow"
              onClick={() => scroll(-1)}
              disabled={!canScrollBack}
              aria-label={`Ver elementos anteriores de ${title}`}
            >
              ‹
            </button>
            <button
              type="button"
              className="shop-carousel-arrow"
              onClick={() => scroll(1)}
              disabled={!canScrollForward}
              aria-label={`Ver elementos siguientes de ${title}`}
            >
              ›
            </button>
          </div>
        )}
      </div>

      {items.length > 0 ? (
        <div
          className="shop-carousel-track"
          ref={trackRef}
          aria-label={ariaLabel || title}
        >
          {items}
        </div>
      ) : (
        <p className="shop-carousel-empty">{emptyMessage}</p>
      )}
    </section>
  );
}
