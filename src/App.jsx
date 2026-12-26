import { useMemo, useRef, useState } from "react";
import Icon from "./components/Icon.jsx";
import ProductCard, { imageFallback } from "./components/ProductCard.jsx";
import ProductDialog from "./components/ProductDialog.jsx";
import CatalogState from "./components/CatalogState.jsx";
import Pagination from "./components/Pagination.jsx";
import { useCatalog } from "./hooks/useCatalog.js";
import { useDebouncedSearch } from "./hooks/useDebouncedSearch.js";
import { usePersistentState } from "./hooks/usePersistentState.js";
import { useRoute } from "./hooks/useRoute.js";
import {
  CATEGORY_LABELS,
  categoryLabel,
  paginate,
  selectProducts,
} from "./utils/products.js";
import {
  DEFAULT_FILTERS,
  STORAGE_KEYS,
  validateFavorites,
  validateFilters,
} from "./utils/storage.js";

const EMPTY_FAVORITES = [];

export default function App() {
  const route = useRoute();
  const isFavorites = route === "favorites";
  const [filters, setFilters, filterStorageFailed] = usePersistentState(
    STORAGE_KEYS.filters,
    DEFAULT_FILTERS,
    validateFilters,
  );
  const [favorites, setFavorites, favoriteStorageFailed] = usePersistentState(
    STORAGE_KEYS.favorites,
    EMPTY_FAVORITES,
    validateFavorites,
  );
  const searchValid =
    filters.query.length <= 80 && !/[\u0000-\u001f]/.test(filters.query);
  const { request, flush, pending } = useDebouncedSearch(
    filters.query,
    searchValid,
  );
  const catalog = useCatalog(request, !isFavorites);
  const [pagination, setPagination] = useState({ key: "", page: 1 });
  const [selected, setSelected] = useState(null);
  const [announcement, setAnnouncement] = useState("");
  const inputRef = useRef(null);
  const resultsRef = useRef(null);
  const favoriteIds = useMemo(
    () => new Set(favorites.map((p) => p.id)),
    [favorites],
  );
  const source = isFavorites ? favorites : catalog.products;
  const filtered = useMemo(
    () =>
      selectProducts(source, {
        ...filters,
        query: isFavorites ? request.query : "",
      }),
    [source, filters, isFavorites, request.query],
  );
  const pageKey = `${route}:${request.query}:${filters.category}:${filters.sort}:${filters.order}:${filters.pageSize}:${filters.stockOnly}`;
  const page = paginate(
    filtered,
    pagination.key === pageKey ? pagination.page : 1,
    filters.pageSize,
  );
  const status =
    !isFavorites && (catalog.status === "loading" || catalog.status === "error")
      ? catalog.status
      : filtered.length
        ? "success"
        : "empty";
  const categories = useMemo(
    () =>
      [
        ...new Set([
          ...Object.keys(CATEGORY_LABELS),
          ...source.map((p) => p.category),
          ...(filters.category !== "all" ? [filters.category] : []),
        ]),
      ].sort((a, b) =>
        categoryLabel(a).localeCompare(categoryLabel(b), "pt-PT"),
      ),
    [source, filters.category],
  );
  const featured =
    catalog.products.find((p) => p.category === "furniture") ||
    catalog.products[0];
  const update = (key, value) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  const reset = () => {
    setFilters({ ...DEFAULT_FILTERS, pageSize: filters.pageSize });
    flush("");
    inputRef.current?.setCustomValidity("");
  };
  const toggleFavorite = (product) => {
    const exists = favoriteIds.has(product.id);
    setFavorites((previous) =>
      exists
        ? previous.filter((p) => p.id !== product.id)
        : [...previous.filter((p) => p.id !== product.id), product],
    );
    setAnnouncement(
      `${product.title}: ${exists ? "removido dos" : "guardado nos"} favoritos.`,
    );
  };
  const submit = (event) => {
    event.preventDefault();
    inputRef.current.setCustomValidity(
      searchValid ? "" : "Usa até 80 caracteres, sem caracteres de controlo.",
    );
    if (event.currentTarget.reportValidity()) flush();
  };
  const changeQuery = (event) => {
    const value = event.target.value;
    event.target.setCustomValidity(
      value.length > 80 || /[\u0000-\u001f]/.test(value)
        ? "Usa até 80 caracteres, sem caracteres de controlo."
        : "",
    );
    update("query", value);
  };
  const changePage = (next) => {
    setPagination({ key: pageKey, page: next });
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const stateMessage =
    status === "loading"
      ? "A carregar produtos…"
      : status === "error"
        ? catalog.error
        : status === "empty"
          ? "Nenhum produto encontrado."
          : `${filtered.length} produtos encontrados. Página ${page.current} de ${page.pages}.`;

  return (
    <>
      <a className="skip-link" href="#conteudo">
        Saltar para o conteúdo
      </a>
      <header className="site-header shell">
        <a className="logo" href="#/catalogo" aria-label="Vitrine — início">
          <span className="logo-symbol">v</span>vitrine
          <span className="logo-dot">.</span>
        </a>
        <nav className="main-nav" aria-label="Navegação principal">
          <a href="#/catalogo" aria-current={!isFavorites ? "page" : undefined}>
            Explorar
          </a>
          <a href="#/favoritos" aria-current={isFavorites ? "page" : undefined}>
            <Icon name="heart" size={17} />
            Favoritos<span className="nav-count">{favorites.length}</span>
          </a>
        </nav>
        <span className="header-note">
          <span className="status-dot" />
          Um mundo de descobertas
        </span>
      </header>
      <main id="conteudo" className="shell">
        {!isFavorites ? (
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-copy">
              <span className="eyebrow">
                <span className="small-line" />
                EXPLORA. DESCOBRE. GUARDA.
              </span>
              <h1 id="hero-title">
                Pequenas descobertas.
                <br />
                <em>Grandes favoritos.</em>
              </h1>
              <p>
                Do essencial ao inesperado. Encontra o que combina
                <br className="desktop-break" /> contigo e guarda tudo num só
                lugar.
              </p>
              <a className="hero-cta" href="#produtos">
                Explorar o catálogo
                <Icon name="arrow" size={19} />
              </a>
              <span className="hero-footnote">
                A tua próxima descoberta começa aqui.
              </span>
            </div>
            <div className="hero-art">
              <span className="art-orbit" />
              <span className="art-dots">✳</span>
              <span className="art-label">OBJETOS COM HISTÓRIA</span>
              <div className="hero-object">
                {featured ? (
                  <img
                    src={featured.thumbnail}
                    alt={featured.title}
                    onError={imageFallback}
                  />
                ) : (
                  <Icon name="box" size={110} />
                )}
              </div>
              <div className="art-note">
                <span>ESCOLHAS QUE INSPIRAM</span>
                <strong>
                  Um novo olhar
                  <br />
                  sobre o quotidiano.
                </strong>
                <span>O EXTRAORDINÁRIO ESTÁ NOS DETALHES ↗</span>
              </div>
              <span className="art-stamp">
                DESCOBRIR
                <br />
                <b>É SÓ O COMEÇO</b>
              </span>
            </div>
          </section>
        ) : (
          <section className="favorites-hero">
            <span className="eyebrow">A TUA COLEÇÃO PESSOAL</span>
            <h1>
              Os teus <em>favoritos.</em>
            </h1>
            <p>
              Boas descobertas merecem ficar. Guardadas neste navegador, mesmo
              depois de voltares.
            </p>
            <span className="favorites-hero-icon">
              <Icon name="heart" size={86} />
            </span>
          </section>
        )}
        <div className="catalog-heading" id="produtos">
          <div>
            <span className="eyebrow">
              {isFavorites
                ? "ESCOLHIDOS POR TI"
                : "ENCONTRA O TEU PRÓXIMO FAVORITO"}
            </span>
            <h2>
              {isFavorites ? "A tua seleção" : "O catálogo"}
              <span className="heading-dot">.</span>
            </h2>
          </div>
          <span className="catalog-caption">
            {isFavorites
              ? `${favorites.length} produtos guardados`
              : "Curiosidade é sempre um bom começo."}
          </span>
        </div>
        <form className="search-form" onSubmit={submit} role="search">
          <label className="sr-only" htmlFor="search">
            Pesquisar produtos
          </label>
          <Icon name="search" size={23} />
          <input
            ref={inputRef}
            id="search"
            name="q"
            type="search"
            maxLength={80}
            value={filters.query}
            onChange={changeQuery}
            placeholder="O que procuras? Experimenta ‘chair’, ‘phone’ ou ‘perfume’…"
            autoComplete="off"
          />
          <span className="search-hint">
            {pending ? "A preparar pesquisa…" : "Enter para pesquisar"}
          </span>
          <button className="primary-button" type="submit">
            Pesquisar
            <Icon name="arrow" size={18} />
          </button>
        </form>
        <p className="search-note">
          Pesquisa os nomes originais em inglês. Os teus filtros ficam guardados
          automaticamente.
        </p>
        {(filterStorageFailed || favoriteStorageFailed) && (
          <p className="storage-warning" role="alert">
            O navegador não permite guardar os dados. Podes continuar a
            explorar, mas as alterações podem perder-se ao fechar a página.
          </p>
        )}
        <div className="catalog-layout">
          <aside className="filter-panel" aria-labelledby="filter-title">
            <div className="filter-heading">
              <h3 id="filter-title">
                <Icon name="sliders" size={18} />
                Filtros
              </h3>
              <button className="text-button" onClick={reset}>
                Limpar
              </button>
            </div>
            <label className="field-label" htmlFor="category">
              Categoria
            </label>
            <select
              id="category"
              value={filters.category}
              onChange={(e) => update("category", e.target.value)}
            >
              <option value="all">Todas as categorias</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {categoryLabel(category)}
                </option>
              ))}
            </select>
            <div className="stock-filter">
              <label>
                <input
                  type="checkbox"
                  checked={filters.stockOnly}
                  onChange={(e) => update("stockOnly", e.target.checked)}
                />
                <span>Apenas em stock</span>
              </label>
              <p>Disponíveis para descobrir.</p>
            </div>
            <div className="filter-note">
              <Icon name="heart" size={24} />
              <h4>Gostaste? Guarda.</h4>
              <p>Um toque no coração e essa descoberta fica contigo.</p>
              <a href="#/favoritos">
                Ver os meus favoritos
                <Icon name="arrow" size={16} />
              </a>
            </div>
            <p className="data-note">
              DADOS POR{" "}
              <a
                href="https://dummyjson.com/docs/products"
                target="_blank"
                rel="noreferrer"
              >
                DummyJSON
                <Icon name="external" size={11} />
              </a>
              <span>
                Catálogo de demonstração.
                <br />
                Preços em USD.
              </span>
            </p>
          </aside>
          <section
            className="results"
            aria-labelledby="results-title"
            aria-busy={status === "loading"}
          >
            <div className="results-toolbar">
              <h3 id="results-title" ref={resultsRef} tabIndex={-1}>
                {status === "loading" ? (
                  "À procura de descobertas…"
                ) : status === "error" ? (
                  "Catálogo indisponível"
                ) : (
                  <>
                    <strong>{filtered.length}</strong>{" "}
                    {filtered.length === 1 ? "descoberta" : "descobertas"}
                    <span> à tua espera</span>
                  </>
                )}
              </h3>
              <div className="sort-controls">
                <label htmlFor="sort">Ordenar por</label>
                <select
                  id="sort"
                  value={filters.sort}
                  onChange={(e) => update("sort", e.target.value)}
                >
                  <option value="title">Nome</option>
                  <option value="price">Preço</option>
                  <option value="rating">Avaliação</option>
                </select>
                <button
                  className="order-button"
                  onClick={() =>
                    update("order", filters.order === "asc" ? "desc" : "asc")
                  }
                  aria-label={`Mudar para ordem ${filters.order === "asc" ? "decrescente" : "crescente"}`}
                  title={`Ordem ${filters.order === "asc" ? "crescente" : "decrescente"}`}
                >
                  {filters.order === "asc" ? "↑" : "↓"}
                </button>
              </div>
            </div>
            <p
              className="sr-only"
              role="status"
              aria-live="polite"
              aria-atomic="true"
            >
              {stateMessage}
            </p>
            {status === "success" ? (
              <>
                <div className="product-grid">
                  {page.items.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      favorite={favoriteIds.has(product.id)}
                      onFavorite={toggleFavorite}
                      onDetails={setSelected}
                    />
                  ))}
                </div>
                <Pagination
                  current={page.current}
                  pages={page.pages}
                  total={filtered.length}
                  pageSize={filters.pageSize}
                  onPage={changePage}
                  onSize={(size) => update("pageSize", size)}
                />
                <p className="results-range">
                  A mostrar {(page.current - 1) * filters.pageSize + 1}–
                  {Math.min(page.current * filters.pageSize, filtered.length)}{" "}
                  de {filtered.length} produtos
                </p>
              </>
            ) : (
              <CatalogState
                status={status}
                error={catalog.error}
                favorites={isFavorites}
                onRetry={() => flush()}
                onReset={reset}
              />
            )}
          </section>
        </div>
        <section className="closing-note">
          <span className="closing-symbol">✳</span>
          <div>
            <h2>As melhores descobertas são as tuas.</h2>
            <p>Explora sem pressa. Guarda o que te faz parar.</p>
          </div>
          <a href="#/favoritos" className="outline-button">
            Os meus favoritos
            <Icon name="heart" size={17} />
          </a>
        </section>
      </main>
      <footer className="site-footer shell">
        <a className="footer-logo" href="#/catalogo">
          vitrine.
        </a>
        <span>Feito para descobrir. Desenvolvido em React.</span>
        <span>
          Projeto M7 <span className="footer-separator">/</span> Dados
          demonstrativos
        </span>
      </footer>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
      {selected && (
        <ProductDialog
          product={selected}
          favorite={favoriteIds.has(selected.id)}
          onFavorite={toggleFavorite}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
