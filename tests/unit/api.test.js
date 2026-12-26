import test from "node:test";
import assert from "node:assert/strict";
import {
  ApiError,
  fetchProducts,
  normalizeCollection,
} from "../../src/services/api.js";

test("aceita as três formas de coleção e rejeita payloads incompatíveis", () => {
  for (const payload of [[], { data: [] }, { products: [] }])
    assert.deepEqual(normalizeCollection(payload), []);
  assert.throws(() => normalizeCollection({ message: "oops" }), ApiError);
});

test("codifica a pesquisa e pede a coleção inteira para paginar no cliente", async () => {
  let request;
  await fetchProducts("  phone & case  ", {
    baseUrl: "/api",
    fetchImpl: async (url, init) => {
      request = { url, init };
      return new Response(JSON.stringify({ products: [{ id: 1 }] }));
    },
  });
  const url = new URL(request.url, "https://local.test");
  assert.equal(url.pathname, "/api/products/search");
  assert.equal(url.searchParams.get("q"), "phone & case");
  assert.equal(url.searchParams.get("limit"), "0");
  assert.equal(request.init.headers.Accept, "application/json");
  assert.equal(request.init.method, "GET");
});

test("404 significa vazio e não tenta interpretar o corpo", async () => {
  const products = await fetchProducts("", {
    fetchImpl: async () => ({
      ok: false,
      status: 404,
      json() {
        throw Error("não executar");
      },
    }),
  });
  assert.deepEqual(products, []);
});

test("verifica HTTP antes de json e comunica limite de pedidos", async () => {
  await assert.rejects(
    fetchProducts("", {
      fetchImpl: async () => ({
        ok: false,
        status: 429,
        json() {
          throw Error("não executar");
        },
      }),
    }),
    (error) =>
      error.code === "http" &&
      error.status === 429 &&
      error.message.includes("muitos pedidos"),
  );
});

test("distingue JSON inválido, falha de rede e formato inesperado", async () => {
  await assert.rejects(
    fetchProducts("", { fetchImpl: async () => new Response("invalid") }),
    { code: "json" },
  );
  await assert.rejects(
    fetchProducts("", {
      fetchImpl: async () => {
        throw TypeError("Failed to fetch");
      },
    }),
    { code: "network" },
  );
  await assert.rejects(
    fetchProducts("", { fetchImpl: async () => Response.json({ wrong: [] }) }),
    { code: "payload" },
  );
});

const pendingFetch = (_url, { signal }) =>
  new Promise((_resolve, reject) => {
    signal.addEventListener(
      "abort",
      () => reject(new DOMException("Cancelado", "AbortError")),
      { once: true },
    );
  });
test("o timeout interrompe o pedido e produz mensagem humana", async () => {
  await assert.rejects(
    fetchProducts("", { timeoutMs: 20, fetchImpl: pendingFetch }),
    { code: "timeout" },
  );
});
test("cancelamento externo não aparece como erro de rede", async () => {
  const controller = new AbortController();
  const promise = fetchProducts("chair", {
    signal: controller.signal,
    fetchImpl: pendingFetch,
  });
  controller.abort();
  await assert.rejects(promise, { name: "AbortError" });
});
test("um pedido já cancelado nunca inicia fetch", async () => {
  let called = false;
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    fetchProducts("", {
      signal: controller.signal,
      fetchImpl: () => {
        called = true;
      },
    }),
    { name: "AbortError" },
  );
  assert.equal(called, false);
});
