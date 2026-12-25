export class ApiError extends Error {
  constructor(message, code = "network", status = null) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export function normalizeCollection(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.products)) return payload.products;
  if (Array.isArray(payload?.data)) return payload.data;
  throw new ApiError(
    "A resposta do catálogo tem um formato inesperado.",
    "payload",
  );
}

export async function fetchProducts(query = "", options = {}) {
  const {
    signal,
    timeoutMs = 8000,
    fetchImpl = globalThis.fetch,
    baseUrl = import.meta.env?.VITE_API_BASE_URL ||
      (import.meta.env?.DEV ? "/api" : "https://dummyjson.com"),
  } = options;
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  if (signal?.aborted) cancel();
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const params = new URLSearchParams({ limit: "0" });
  if (query.trim()) params.set("q", query.trim());
  const endpoint = query.trim() ? "/products/search" : "/products";

  try {
    controller.signal.throwIfAborted();
    const response = await fetchImpl(
      `${baseUrl.replace(/\/$/, "")}${endpoint}?${params}`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      },
    );
    if (!response.ok) {
      if (response.status === 404) return [];
      const message =
        response.status === 429
          ? "O catálogo recebeu muitos pedidos. Aguarda um momento e tenta de novo."
          : "Não foi possível carregar o catálogo. Tenta de novo dentro de instantes.";
      throw new ApiError(message, "http", response.status);
    }
    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      if (controller.signal.aborted) throw error;
      throw new ApiError(
        "O catálogo devolveu uma resposta inválida. Tenta de novo.",
        "json",
      );
    }
    controller.signal.throwIfAborted();
    return normalizeCollection(payload);
  } catch (error) {
    if (signal?.aborted)
      throw new DOMException("Pedido cancelado", "AbortError");
    if (timedOut)
      throw new ApiError(
        "O catálogo demorou mais de 8 segundos a responder. Tenta de novo.",
        "timeout",
      );
    if (error instanceof ApiError) throw error;
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Não foi possível ligar ao catálogo. Verifica a ligação à Internet e tenta de novo.",
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}
