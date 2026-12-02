import { useEffect, useState } from 'react';

export default function ProductGallery({ images = [], productName = 'Producto' }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState(() => new Set());
  const safeImages = images.filter((image) => image?.url);
  const activeImage = safeImages[activeIndex];
  const activeImageFailed = activeImage && failedImages.has(activeImage.url);

  useEffect(() => {
    setActiveIndex(0);
    setFailedImages(new Set());
  }, [images]);

  return (
    <div className="shop-product-gallery">
      <div className="shop-product-gallery-main">
        {activeImage && !activeImageFailed ? (
          <img
            src={activeImage.url}
            alt={productName}
            onError={() => setFailedImages((previous) => new Set(previous).add(activeImage.url))}
          />
        ) : (
          <div className="shop-product-gallery-placeholder-inner">
            <span>{String(productName).trim().charAt(0).toLocaleUpperCase('es-ES') || 'R'}</span>
            <small>Imagen no disponible</small>
          </div>
        )}
      </div>

      {safeImages.length > 1 && (
        <div className="shop-product-gallery-thumbnails" aria-label="Imágenes del producto">
          {safeImages.map((image, index) => (
            <button
              type="button"
              key={image._id || image.url}
              className={index === activeIndex ? 'is-active' : ''}
              onClick={() => setActiveIndex(index)}
              aria-label={`Ver imagen ${index + 1}`}
              aria-pressed={index === activeIndex}
            >
              <img src={image.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
