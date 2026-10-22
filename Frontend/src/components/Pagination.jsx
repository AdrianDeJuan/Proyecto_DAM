export default function Pagination({ pagination, onPageChange }) {
  if (!pagination?.totalPages || pagination.totalPages <= 1) return null;

  const { page, totalPages, hasPreviousPage, hasNextPage } = pagination;

  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);

  for (let current = start; current <= end; current += 1) {
    pages.push(current);
  }

  return (
    <div className="pagination">
      <button
        className="button button-ghost"
        disabled={!hasPreviousPage}
        onClick={() => onPageChange(page - 1)}
      >
        ← Anterior
      </button>

      <div className="page-numbers">
        {pages.map((current) => (
          <button
            key={current}
            className={`page-number ${current === page ? 'active' : ''}`}
            onClick={() => onPageChange(current)}
          >
            {current}
          </button>
        ))}
      </div>

      <button
        className="button button-ghost"
        disabled={!hasNextPage}
        onClick={() => onPageChange(page + 1)}
      >
        Siguiente →
      </button>
    </div>
  );
}
