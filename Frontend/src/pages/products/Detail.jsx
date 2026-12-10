import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ErrorMessage from '../../components/ErrorMessage';
import Skeleton from '../../components/Skeleton';
import { useProducts } from '../../hooks/useProducts';
import { ROUTES } from '../../routes/paths';

const currency = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const statusLabels = {
  available: 'Disponible',
  reserved: 'Reservado',
  sold: 'Vendido',
  draft: 'Borrador'
};

function displayAttribute(definitions, key, value) {
  const definition = definitions.find((item) => item.key === key);
  const label = definition?.label || key;
  return `${label}: ${typeof value === 'boolean' ? (value ? 'Sí' : 'No') : value}`;
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const {
    loadProduct,
    changeProductStatus
  } = useProducts();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [imageUnavailable, setImageUnavailable] = useState(false);

  async function refresh() {
    setLoading(true);
    setError('');
    try {
      setProduct(await loadProduct(id));
    } catch (err) {
      setError(err.message || 'No se pudo cargar el producto.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // refresh intentionally uses the current product ID.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const productImage = product?.images?.find((image) => image?.isMain && image?.url)?.url
    || product?.images?.find((image) => image?.url)?.url
    || '';

  useEffect(() => {
    setImageUnavailable(false);
  }, [productImage]);

  async function publish() {
    setBusy(true);
    setError('');
    try {
      await changeProductStatus(id, 'available');
      await refresh();
    } catch (err) {
      setError(err.message || 'No se pudo publicar el producto.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Skeleton variant="form" count={5} />;
  if (!product) {
    return <ErrorMessage message={error || 'Producto no encontrado.'}>
      <Link to={ROUTES.products}>Volver a productos</Link>
    </ErrorMessage>;
  }

  const variants = product.variants || [];
  const productDefinitions = product.category?.productAttributes || [];
  const variantDefinitions = product.category?.variantAttributes || [];
  const hasProductImage = Boolean(productImage) && !imageUnavailable;

  return (
    <section className="product-detail-page">
      <Link className="back-link" to={ROUTES.products}>← Volver a productos</Link>
      <header className="page-header compact">
        <div>
          <p className="eyebrow">DETALLE DEL PRODUCTO</p>
          <h1>{product.name}</h1>
          <p className="muted">{product.category?.name || 'Sin categoría'} · {statusLabels[product.status] || product.status}</p>
        </div>
        <div className="entity-header-actions">
          <Link className="button button-secondary" to={ROUTES.productEdit(product._id)}>Editar producto</Link>
          <Link className="button" to={ROUTES.variantNewForProduct(product._id)}>＋ Añadir variante</Link>
        </div>
      </header>

      <ErrorMessage message={error} />

      <article className={`card product-detail-summary ${hasProductImage ? 'has-image' : 'no-image'}`}>
        {hasProductImage && (
          <img
            src={productImage}
            alt={product.name}
            onError={() => setImageUnavailable(true)}
          />
        )}
        <div className="product-detail-information">
          <h2>Información general</h2>
          <p>{product.description}</p>
          <dl className="product-detail-attributes">
            {Object.entries(product.attributes || {}).map(([key, value]) => (
              <div key={key}><dt>{displayAttribute(productDefinitions, key, value).split(':')[0]}</dt><dd>{String(value)}</dd></div>
            ))}
          </dl>
          <p className="muted">Vendedor: {product.seller?.displayName || product.seller?.user?.name || 'No disponible'}</p>
          <p className="muted">Ubicación: {[product.location?.city, product.location?.street].filter(Boolean).join(', ') || 'No disponible'}</p>
        </div>
      </article>

      <div className="product-variants-heading">
        <div>
          <p className="eyebrow">INVENTARIO</p>
          <h2>Variantes ({variants.length})</h2>
          <p className="muted">Cada variante tiene su propio SKU, precio, stock y atributos.</p>
        </div>
        {product.status === 'draft' && variants.some((variant) => variant.isActive !== false && variant.status === 'available') && (
          <button type="button" className="button" disabled={busy} onClick={publish}>
            {busy ? 'Publicando…' : 'Publicar producto'}
          </button>
        )}
      </div>

      {variants.length === 0 ? (
        <div className="empty card">
          <h3>Este producto todavía no tiene variantes</h3>
          <p>Añade la primera variante para asignarle SKU, precio, stock y características.</p>
          <Link className="button" to={ROUTES.variantNewForProduct(product._id)}>Añadir primera variante</Link>
        </div>
      ) : (
        <div className="table-container card">
          <table className="data-table">
            <thead>
              <tr><th>SKU</th><th>Atributos</th><th>Precio</th><th>Stock</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {variants.map((variant) => (
                <tr key={variant._id}>
                  <td><strong>{variant.sku}</strong></td>
                  <td>{Object.entries(variant.attributes || {}).map(([key, value]) => displayAttribute(variantDefinitions, key, value)).join(' · ') || 'Sin atributos'}</td>
                  <td>{currency.format(variant.price || 0)}</td>
                  <td>{variant.stock ?? 0}</td>
                  <td>{variant.status === 'available' ? 'Disponible' : variant.status}</td>
                  <td><Link className="button button-ghost button-small" to={ROUTES.variantEdit(variant._id)}>Editar</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
