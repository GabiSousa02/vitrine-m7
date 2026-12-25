import { normalizeProducts } from "./products.js";

export const STORAGE_KEYS = {
  filters: "vitrine:filters:v1",
  favorites: "vitrine:favorites:v1",
};
export const DEFAULT_FILTERS = {
  query: "",
  category: "all",
  sort: "title",
  order: "asc",
  pageSize: 12,
  stockOnly: false,
};
export function validateFilters(value) {
  if (!value || typeof value !== "object") return { ...DEFAULT_FILTERS };
  return {
    query:
      typeof value.query === "string"
        ? value.query.slice(0, 80).replace(/[\u0000-\u001f]/g, "")
        : "",
    category:
      typeof value.category === "string" &&
      /^[a-z-]{1,50}$/.test(value.category)
        ? value.category
        : "all",
    sort: ["title", "price", "rating"].includes(value.sort)
      ? value.sort
      : "title",
    order: ["asc", "desc"].includes(value.order) ? value.order : "asc",
    pageSize: [6, 12, 24].includes(value.pageSize) ? value.pageSize : 12,
    stockOnly: value.stockOnly === true,
  };
}
export function validateFavorites(value) {
  if (!Array.isArray(value)) return [];
  return normalizeProducts(
    value
      .slice(0, 250)
      .map((p) => ({ ...p, meta: { updatedAt: p?.updatedAt } })),
  );
}

export function readStored(
  key,
  fallback,
  validate,
  storage = globalThis.localStorage,
) {
  try {
    const raw = storage.getItem(key);
    return {
      value: raw === null ? fallback : validate(JSON.parse(raw)),
      failed: false,
    };
  } catch {
    return { value: fallback, failed: true };
  }
}
