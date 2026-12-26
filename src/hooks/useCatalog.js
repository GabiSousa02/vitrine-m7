import { useEffect, useState } from "react";
import { fetchProducts } from "../services/api.js";
import { normalizeProducts } from "../utils/products.js";

export function useCatalog(request, enabled = true) {
  const [state, setState] = useState({
    status: "loading",
    products: [],
    error: null,
  });
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setState({ status: "loading", products: [], error: null });
    fetchProducts(request.query, { signal: controller.signal })
      .then((rows) => {
        if (controller.signal.aborted) return;
        const products = normalizeProducts(rows);
        setState({
          status: products.length ? "success" : "empty",
          products,
          error: null,
        });
      })
      .catch((error) => {
        if (controller.signal.aborted || error.name === "AbortError") return;
        setState({ status: "error", products: [], error: error.message });
      });
    return () => controller.abort();
  }, [request.query, request.revision, enabled]);
  return state;
}
