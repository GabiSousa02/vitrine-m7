export const CATEGORY_LABELS = {
  beauty: "Beleza",
  fragrances: "Perfumes",
  furniture: "Mobiliário",
  groceries: "Mercearia",
  "home-decoration": "Decoração",
  "kitchen-accessories": "Cozinha",
  laptops: "Portáteis",
  "mens-shirts": "Camisas",
  "mens-shoes": "Calçado de homem",
  "mens-watches": "Relógios de homem",
  "mobile-accessories": "Acessórios tecnológicos",
  motorcycle: "Motociclos",
  "skin-care": "Cuidados de pele",
  smartphones: "Telemóveis",
  "sports-accessories": "Desporto",
  sunglasses: "Óculos de sol",
  tablets: "Tablets",
  tops: "Tops",
  vehicle: "Automóveis",
  "womens-bags": "Malas",
  "womens-dresses": "Vestidos",
  "womens-jewellery": "Joalharia",
  "womens-shoes": "Calçado de mulher",
  "womens-watches": "Relógios de mulher",
};
export const categoryLabel = (category) =>
  CATEGORY_LABELS[category] || category || "Outros";
const text = (value, fallback = "—") =>
  typeof value === "string" && value.trim() ? value.trim() : fallback;
const number = (value) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null;
export const safeImage = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "/placeholder.svg";
  } catch {
    return "/placeholder.svg";
  }
};

export function normalizeProduct(raw) {
  if (!raw || !Number.isSafeInteger(raw.id) || raw.id < 1) return null;
  return {
    id: raw.id,
    title: text(raw.title),
    description: text(raw.description, "Sem descrição disponível."),
    brand: text(raw.brand, "Marca independente"),
    category: text(raw.category, "other"),
    price: number(raw.price),
    rating: number(raw.rating) <= 5 ? number(raw.rating) : null,
    stock: number(raw.stock),
    thumbnail: safeImage(raw.thumbnail),
    updatedAt:
      typeof raw.meta?.updatedAt === "string" &&
      Number.isFinite(Date.parse(raw.meta.updatedAt))
        ? raw.meta.updatedAt
        : null,
  };
}

export function normalizeProducts(rows) {
  const seen = new Set();
  return rows.map(normalizeProduct).filter((product) => {
    if (!product || seen.has(product.id)) return false;
    seen.add(product.id);
    return true;
  });
}

export const formatPrice = (value) =>
  value === null
    ? "—"
    : new Intl.NumberFormat("pt-PT", {
        style: "currency",
        currency: "USD",
      }).format(value);
export const formatNumber = (value) =>
  value === null
    ? "—"
    : value.toLocaleString("pt-PT", { maximumFractionDigits: 1 });
export const formatDate = (value) =>
  !value || !Number.isFinite(Date.parse(value))
    ? "—"
    : new Intl.DateTimeFormat("pt-PT", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(new Date(value));

const collator = new Intl.Collator("pt-PT", {
  sensitivity: "base",
  numeric: true,
});
export function selectProducts(
  products,
  {
    category = "all",
    stockOnly = false,
    sort = "title",
    order = "asc",
    query = "",
  } = {},
) {
  const needle = query.trim().toLocaleLowerCase("pt-PT");
  const field = ["title", "price", "rating"].includes(sort) ? sort : "title";
  const direction = order === "desc" ? -1 : 1;
  return products
    .filter(
      (p) =>
        (category === "all" || p.category === category) &&
        (!stockOnly || p.stock > 0) &&
        (!needle ||
          `${p.title} ${p.description} ${p.brand} ${p.category}`
            .toLocaleLowerCase("pt-PT")
            .includes(needle)),
    )
    .sort((a, b) => {
      if (a[field] === null && b[field] !== null) return 1;
      if (b[field] === null && a[field] !== null) return -1;
      const comparison =
        field === "title"
          ? collator.compare(a.title, b.title)
          : (a[field] ?? 0) - (b[field] ?? 0);
      return comparison * direction || a.id - b.id;
    });
}

export function paginate(products, page, size) {
  const pageSize = [6, 12, 24].includes(Number(size)) ? Number(size) : 12;
  const pages = Math.max(1, Math.ceil(products.length / pageSize));
  const current = Math.min(Math.max(1, Number(page) || 1), pages);
  return {
    items: products.slice((current - 1) * pageSize, current * pageSize),
    pages,
    current,
  };
}
