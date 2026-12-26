import Icon from "./Icon.jsx";

export default function Pagination({
  current,
  pages,
  total,
  pageSize,
  onPage,
  onSize,
}) {
  const visible = [...new Set([1, current - 1, current, current + 1, pages])]
    .filter((page) => page >= 1 && page <= pages)
    .sort((a, b) => a - b);
  return (
    <div className="pagination-bar">
      <label className="page-size">
        Mostrar{" "}
        <select
          value={pageSize}
          onChange={(e) => onSize(Number(e.target.value))}
          aria-label="Produtos por página"
        >
          {[6, 12, 24].map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>{" "}
        por página
      </label>
      <nav aria-label="Paginação" className="pagination">
        <button
          disabled={current === 1}
          onClick={() => onPage(current - 1)}
          aria-label="Página anterior"
        >
          <Icon name="chevron" size={16} className="reverse" />
        </button>
        {visible.map((page, index) => (
          <span className="page-slot" key={page}>
            {index > 0 && page - visible[index - 1] > 1 && (
              <span className="ellipsis">…</span>
            )}
            <button
              aria-current={page === current ? "page" : undefined}
              aria-label={`Página ${page}`}
              onClick={() => onPage(page)}
            >
              {page}
            </button>
          </span>
        ))}
        <button
          disabled={current === pages || total === 0}
          onClick={() => onPage(current + 1)}
          aria-label="Página seguinte"
        >
          <Icon name="chevron" size={16} />
        </button>
      </nav>
    </div>
  );
}
