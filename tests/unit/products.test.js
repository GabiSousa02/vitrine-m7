import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeProduct,
  normalizeProducts,
  selectProducts,
  paginate,
  safeImage,
  formatDate,
  formatPrice,
} from "../../src/utils/products.js";
import {
  DEFAULT_FILTERS,
  readStored,
  validateFavorites,
  validateFilters,
} from "../../src/utils/storage.js";

test("valida campos, substitui valores inválidos e remove duplicados", () => {
  assert.equal(normalizeProduct({ id: -1 }), null);
  const p = normalizeProduct({
    id: 1,
    title: "",
    price: "12",
    stock: -1,
    rating: 7,
    thumbnail: "javascript:alert(1)",
  });
  assert.equal(p.title, "—");
  assert.equal(p.price, null);
  assert.equal(p.stock, null);
  assert.equal(p.rating, null);
  assert.equal(p.thumbnail, "/placeholder.svg");
  assert.equal(normalizeProducts([{ id: 1 }, { id: 1 }, { id: 2 }]).length, 2);
});
test("aceita apenas URLs de imagem HTTPS", () => {
  assert.equal(safeImage("http://unsafe.test/x"), "/placeholder.svg");
  assert.equal(safeImage("https://safe.test/x"), "https://safe.test/x");
});
test("combina filtro stock pesquisa e ordenação sem modificar a origem", () => {
  const products = [
    { id: 1, title: "Árvore", category: "home", stock: 2, price: 30 },
    { id: 2, title: "Banco", category: "home", stock: 0, price: 10 },
    { id: 3, title: "Cadeira", category: "home", stock: 1, price: 20 },
    { id: 4, title: "Telefone", category: "tech", stock: 1, price: 5 },
  ];
  assert.deepEqual(
    selectProducts(products, {
      category: "home",
      stockOnly: true,
      sort: "price",
      order: "desc",
    }).map((p) => p.id),
    [1, 3],
  );
  assert.deepEqual(
    selectProducts(products, { query: "CADEIRA" }).map((p) => p.id),
    [3],
  );
  assert.deepEqual(
    products.map((p) => p.id),
    [1, 2, 3, 4],
  );
});
test("preços desconhecidos ficam no fim nas duas ordens", () => {
  const products = [
    { id: 1, price: null },
    { id: 2, price: 20 },
    { id: 3, price: 5 },
  ];
  assert.deepEqual(
    selectProducts(products, { sort: "price", order: "asc" }).map((p) => p.id),
    [3, 2, 1],
  );
  assert.deepEqual(
    selectProducts(products, { sort: "price", order: "desc" }).map((p) => p.id),
    [2, 3, 1],
  );
});
test("a paginação corrige páginas fora dos limites e tamanhos inválidos", () => {
  const products = Array.from({ length: 14 }, (_, id) => ({ id }));
  assert.equal(paginate(products, 99, 6).current, 3);
  assert.equal(paginate(products, 99, 6).items.length, 2);
  assert.equal(paginate(products, -3, 999).items.length, 12);
  assert.equal(paginate([], 4, 6).pages, 1);
});
test("formata datas inválidas e preserva a moeda USD", () => {
  assert.equal(formatDate("invalid"), "—");
  assert.equal(formatPrice(null), "—");
  assert.match(formatPrice(12.5), /12,50/);
  assert.match(formatPrice(12.5), /US\$|USD/);
});
test("valida filtros persistidos e ignora valores fora das listas permitidas", () => {
  const filters = validateFilters({
    query: "x".repeat(100),
    sort: "injection",
    order: "no",
    category: "<script>",
    pageSize: 999,
    stockOnly: "true",
  });
  assert.equal(filters.query.length, 80);
  assert.deepEqual({ ...filters, query: "" }, DEFAULT_FILTERS);
});
test("localStorage corrompido e acesso bloqueado não impedem abrir a aplicação", () => {
  const corrupt = { getItem: () => "{oops" };
  assert.deepEqual(readStored("key", [], validateFavorites, corrupt), {
    value: [],
    failed: true,
  });
  const blocked = {
    getItem: () => {
      throw new Error("SecurityError");
    },
  };
  assert.equal(readStored("key", [], validateFavorites, blocked).failed, true);
});
test("favoritos restauram snapshots válidos, data e IDs únicos", () => {
  const saved = [
    {
      id: 1,
      title: "Produto",
      price: 12,
      stock: 2,
      updatedAt: "2024-01-01T00:00:00Z",
    },
    { id: 1 },
    { id: -1 },
  ];
  const restored = validateFavorites(saved);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].updatedAt, saved[0].updatedAt);
});
