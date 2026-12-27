import { test, expect } from "@playwright/test";

const products = Array.from({ length: 15 }, (_, i) => ({
  id: i + 1,
  title: `Produto ${String(i + 1).padStart(2, "0")}`,
  description: "Um produto de teste para explorar.",
  brand: "Vitrine",
  category: i % 2 ? "beauty" : "furniture",
  price: 10 + i,
  rating: 3 + i / 10,
  stock: i % 3 === 0 ? 0 : 10,
  thumbnail: "https://example.test/product.png",
  meta: { updatedAt: "2024-05-23T08:56:21Z" },
}));
async function mockCatalog(page, handler) {
  await page.route(
    "**/api/products**",
    handler || ((route) => route.fulfill({ json: { products } })),
  );
  await page.route("https://example.test/**", (route) => route.abort());
}
test("filtra, ordena e pagina no cliente sem voltar à API", async ({
  page,
}) => {
  let calls = 0;
  await mockCatalog(page, (route) => {
    calls++;
    return route.fulfill({ json: { products } });
  });
  await page.goto("/");
  await expect(page.locator(".product-card")).toHaveCount(12);
  const initialCalls = calls;
  await page.getByLabel("Produtos por página").selectOption("6");
  await expect(page.locator(".product-card")).toHaveCount(6);
  await page.getByRole("button", { name: "Página seguinte" }).click();
  await expect(page.locator(".product-card h3").first()).toHaveText(
    "Produto 07",
  );
  await page.getByLabel("Categoria", { exact: true }).selectOption("beauty");
  await expect(
    page.getByRole("button", { name: "Página 1", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.getByLabel("Ordenar por").selectOption("price");
  await page
    .getByRole("button", { name: "Mudar para ordem decrescente" })
    .click();
  await expect(page.locator(".product-card h3").first()).toHaveText(
    "Produto 14",
  );
  await page.getByLabel("Apenas em stock").check();
  await expect(page.locator(".product-card")).toHaveCount(5);
  expect(calls).toBe(initialCalls);
});
test("debounce espera pela escrita e Enter pesquisa imediatamente", async ({
  page,
}) => {
  const queries = [];
  await mockCatalog(page, (route) => {
    queries.push(new URL(route.request().url()).searchParams.get("q"));
    return route.fulfill({ json: { products } });
  });
  await page.goto("/");
  await expect(page.locator(".product-card")).toHaveCount(12);
  await page.clock.install();
  await page.getByLabel("Pesquisar produtos").fill("phone");
  await page.clock.runFor(250);
  expect(queries).not.toContain("phone");
  await page.clock.runFor(200);
  await expect.poll(() => queries.includes("phone")).toBe(true);
  await page.getByLabel("Pesquisar produtos").fill("chair");
  await page.getByLabel("Pesquisar produtos").press("Enter");
  await expect.poll(() => queries.includes("chair")).toBe(true);
});
test("favoritos e filtros sobrevivem ao reload e favoritos abrem sem API", async ({
  page,
}) => {
  await mockCatalog(page);
  await page.goto("/");
  await page
    .getByRole("button", { name: "Guardar Produto 01 nos favoritos" })
    .click();
  await page.getByLabel("Produtos por página").selectOption("6");
  await page.getByLabel("Ordenar por").selectOption("price");
  await page.reload();
  await expect(page.getByLabel("Ordenar por")).toHaveValue("price");
  await expect(page.getByLabel("Produtos por página")).toHaveValue("6");
  await expect(
    page.getByRole("button", { name: "Remover Produto 01 dos favoritos" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "Favoritos 1", exact: true }).click();
  await page.route("**/api/products**", (route) => route.abort());
  await page.reload();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Ver detalhes de Produto 01" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Remover Produto 01 dos favoritos" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Ainda sem favoritos por aqui" }),
  ).toBeVisible();
});
test("apresenta loading, erro, retry e vazio", async ({ page }) => {
  let mode = "error";
  await mockCatalog(page, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return route.fulfill({
      status: mode === "error" ? 503 : 200,
      json: mode === "error" ? { message: "Unavailable" } : { data: [] },
    });
  });
  await page.goto("/");
  await expect(page.locator(".results")).toHaveAttribute("aria-busy", "true");
  await expect(
    page.getByRole("button", { name: "Tentar de novo" }),
  ).toBeVisible();
  mode = "empty";
  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(
    page.getByRole("heading", { name: "Não encontrámos essa descoberta" }),
  ).toBeVisible();
});
test("sem overflow horizontal e com fallback de imagem", async ({
  page,
}, testInfo) => {
  await mockCatalog(page);
  await page.goto("/");
  await expect(page.locator(".product-card")).toHaveCount(12);
  await expect(page.locator(".product-card img").first()).toHaveAttribute(
    "src",
    "/placeholder.svg",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("catalogo.png"),
    fullPage: true,
  });
});
