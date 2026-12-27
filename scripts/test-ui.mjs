import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost/",
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.localStorage = dom.window.localStorage;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Object.defineProperty(globalThis, "navigator", {
  value: dom.window.navigator,
  configurable: true,
});
dom.window.HTMLElement.prototype.scrollIntoView = function () {};
dom.window.HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute("open", "");
};
dom.window.HTMLDialogElement.prototype.close = function () {
  this.removeAttribute("open");
};

await build({
  entryPoints: ["src/App.jsx"],
  outfile: "tests/.generated/app.js",
  bundle: true,
  format: "esm",
  platform: "node",
  packages: "external",
  jsx: "automatic",
  preserveSymlinks: true,
  define: {
    "import.meta.env.DEV": "true",
    "import.meta.env.VITE_API_BASE_URL": '"/api"',
  },
});

const React = await import("react");
const { render, screen, fireEvent, waitFor, cleanup, act } =
  await import("@testing-library/react");
const { default: App } = await import("../tests/.generated/app.js");
const products = Array.from({ length: 15 }, (_, i) => ({
  id: i + 1,
  title: `Produto ${String(i + 1).padStart(2, "0")}`,
  description: "Um produto de teste.",
  brand: "Vitrine",
  category: i % 2 ? "beauty" : "furniture",
  price: 10 + i,
  rating: 3 + i / 10,
  stock: i % 3 === 0 ? 0 : 10,
  thumbnail: "https://example.test/product.png",
  meta: { updatedAt: "2024-05-23T08:56:21Z" },
}));
let calls = [];
function prepare(handler) {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push(String(url));
    return handler ? handler(url, options) : Response.json({ products });
  };
}
const mount = () => render(React.createElement(App));
const cards = () => document.querySelectorAll(".product-card");
const loaded = () => waitFor(() => assert.equal(cards().length, 12));
afterEach(() => cleanup());

test("UI: filtro, ordenação e paginação não iniciam pedidos HTTP", async () => {
  prepare();
  mount();
  await loaded();
  const count = calls.length;
  fireEvent.change(screen.getByLabelText("Produtos por página"), {
    target: { value: "6" },
  });
  assert.equal(cards().length, 6);
  fireEvent.click(screen.getByRole("button", { name: "Página seguinte" }));
  assert.match(cards()[0].textContent, /Produto 07/);
  fireEvent.change(screen.getByLabelText("Categoria", { exact: true }), {
    target: { value: "beauty" },
  });
  assert.equal(
    screen
      .getByRole("button", { name: "Página 1", exact: true })
      .getAttribute("aria-current"),
    "page",
  );
  fireEvent.change(screen.getByLabelText("Ordenar por"), {
    target: { value: "price" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Mudar para ordem decrescente" }),
  );
  assert.match(cards()[0].textContent, /Produto 14/);
  fireEvent.click(screen.getByLabelText("Apenas em stock"));
  assert.equal(cards().length, 5);
  assert.equal(calls.length, count);
});

test("UI: debounce espera 400 ms e Enter faz pesquisa imediata", async () => {
  prepare();
  mount();
  await loaded();
  fireEvent.change(screen.getByLabelText("Pesquisar produtos"), {
    target: { value: "phone" },
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 200));
  });
  assert.equal(
    calls.some((url) => url.includes("q=phone")),
    false,
  );
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 250));
  });
  assert.equal(
    calls.some((url) => url.includes("q=phone")),
    true,
  );
  fireEvent.change(screen.getByLabelText("Pesquisar produtos"), {
    target: { value: "chair" },
  });
  fireEvent.submit(screen.getByRole("search"));
  await waitFor(() =>
    assert.equal(
      calls.some((url) => url.includes("q=chair")),
      true,
    ),
  );
});

test("UI: favoritos e critérios restauram depois de desmontar e montar", async () => {
  prepare();
  const instance = mount();
  await loaded();
  fireEvent.click(
    screen.getByRole("button", { name: "Guardar Produto 01 nos favoritos" }),
  );
  fireEvent.change(screen.getByLabelText("Produtos por página"), {
    target: { value: "6" },
  });
  fireEvent.change(screen.getByLabelText("Ordenar por"), {
    target: { value: "price" },
  });
  instance.unmount();
  mount();
  await waitFor(() => assert.equal(cards().length, 6));
  assert.equal(screen.getByLabelText("Ordenar por").value, "price");
  assert.equal(
    screen
      .getByRole("button", { name: "Remover Produto 01 dos favoritos" })
      .getAttribute("aria-pressed"),
    "true",
  );
});

test("UI: favoritos guardados funcionam com API indisponível e sem novo GET", async () => {
  prepare();
  const instance = mount();
  await loaded();
  fireEvent.click(
    screen.getByRole("button", { name: "Guardar Produto 01 nos favoritos" }),
  );
  instance.unmount();
  window.history.replaceState(null, "", "/#/favoritos");
  const count = calls.length;
  globalThis.fetch = () => {
    throw Error("A vista não deve consultar a API");
  };
  mount();
  assert.equal(cards().length, 1);
  assert.equal(calls.length, count);
  fireEvent.click(
    screen.getByRole("button", { name: "Remover Produto 01 dos favoritos" }),
  );
  assert.ok(
    screen.getByRole("heading", { name: "Ainda sem favoritos por aqui" }),
  );
});

test("UI: loading, erro humano, Retry e vazio são renderizados", async () => {
  let mode = "error";
  prepare(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    return mode === "error"
      ? new Response("", { status: 503 })
      : Response.json({ data: [] });
  });
  mount();
  assert.equal(
    document.querySelector(".results").getAttribute("aria-busy"),
    "true",
  );
  await screen.findByRole("button", { name: "Tentar de novo" });
  mode = "empty";
  fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
  await screen.findByRole("heading", {
    name: "Não encontrámos essa descoberta",
  });
  assert.equal(
    document.querySelector(".results").getAttribute("aria-busy"),
    "false",
  );
});

test("UI: abrir detalhes, guardar favorito e fechar repõe o foco", async () => {
  prepare();
  mount();
  await loaded();
  const opener = screen.getByRole("button", {
    name: "Ver detalhes de Produto 01",
  });
  opener.focus();
  fireEvent.click(opener);
  assert.ok(screen.getByRole("dialog"));
  assert.match(screen.getByRole("dialog").textContent, /Atualizado em/);
  fireEvent.click(
    screen.getByRole("button", { name: "Guardar nos favoritos", exact: true }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Fechar detalhes" }));
  assert.equal(screen.queryByRole("dialog"), null);
  assert.equal(document.activeElement, opener);
});

test("UI: erro de imagem usa o fallback local", async () => {
  prepare();
  mount();
  await loaded();
  const image = document.querySelector(".product-card img");
  fireEvent.error(image);
  assert.equal(image.getAttribute("src"), "/placeholder.svg");
});

test("UI: filtros e favoritos sincronizam entre separadores pelo evento storage", async () => {
  prepare();
  mount();
  await loaded();
  act(() =>
    window.dispatchEvent(
      new window.StorageEvent("storage", {
        key: "vitrine:favorites:v1",
        newValue: JSON.stringify([
          { ...products[0], updatedAt: products[0].meta.updatedAt },
        ]),
      }),
    ),
  );
  assert.ok(
    screen.getByRole("button", { name: "Remover Produto 01 dos favoritos" }),
  );
});
