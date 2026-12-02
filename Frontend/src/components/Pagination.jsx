export default function Pagination({
  currentPage = 1,
  totalPages = 0,
  onPageChange
}) {
  if (totalPages <= 1) return null;

  const pageNumbers = Array.from(
    { length: totalPages },
    (_, index) => index + 1
  ).filter((page) => (
    page === 1 ||
    page === totalPages ||
    Math.abs(page - currentPage) <= 1
  ));

  const visiblePages = pageNumbers.reduce((result, page, index) => {
    if (index > 0 && page - pageNumbers[index - 1] > 1) {
      result.push('ellipsis');
    }
    result.push(page);
    return result;
  }, []);

  return (
    <nav className="shop-pagination" aria-label="Paginación del catálogo">
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
      >
        Anterior
      </button>

      <div className="shop-pagination-pages">
        {visiblePages.map((page, index) => (
          page === 'ellipsis' ? (
            <span key={`ellipsis-${index}`} aria-hidden="true">…</span>
          ) : (
            <button
              key={page}
              type="button"
              className={page === currentPage ? 'is-current' : ''}
              aria-current={page === currentPage ? 'page' : undefined}
              onClick={() => onPageChange(page)}
            >
              {page}
            </button>
          )
        ))}
      </div>

      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
      >
        Siguiente
      </button>
    </nav>
  );
}
