import ProductCard from './ProductCard.jsx';

export default function ProductGrid({ products = [] }) {
  if (!products.length) {
    return (
      <div className="shop-empty-state">
        <span className="shop-empty-state-icon" aria-hidden="true">⌕</span>
        <h2>No hemos encontrado productos</h2>
        <p>Prueba a cambiar la búsqueda o eliminar alguno de los filtros.</p>
      </div>
    );
  }

  return (
    <div className="shop-product-grid">
      {products.map((product) => (
        <ProductCard key={product._id} product={product} />
      ))}
    </div>
  );
}
