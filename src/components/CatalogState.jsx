import Icon from "./Icon.jsx";

export default function CatalogState({
  status,
  error,
  favorites,
  onRetry,
  onReset,
}) {
  if (status === "loading")
    return (
      <div className="skeleton-grid" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="skeleton-card">
            <div />
            <span />
            <span />
          </div>
        ))}
      </div>
    );
  return (
    <div className="state-panel">
      <span className="state-icon">
        <Icon
          name={status === "error" ? "retry" : favorites ? "heart" : "search"}
          size={30}
        />
      </span>
      <h3>
        {status === "error"
          ? "Uma pequena pausa nas descobertas"
          : favorites
            ? "Ainda sem favoritos por aqui"
            : "Não encontrámos essa descoberta"}
      </h3>
      <p>
        {status === "error"
          ? error
          : favorites
            ? "Guarda produtos com o coração. Se já guardaste alguns, experimenta limpar os filtros."
            : "Experimenta outra palavra ou ajusta os filtros. A pesquisa usa os nomes originais em inglês."}
      </p>
      <button
        className="primary-button"
        onClick={status === "error" ? onRetry : onReset}
      >
        {status === "error" ? (
          <>
            <Icon name="retry" size={18} />
            Tentar de novo
          </>
        ) : (
          "Limpar pesquisa e filtros"
        )}
      </button>
    </div>
  );
}
