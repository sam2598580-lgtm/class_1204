import { writeFile } from "node:fs/promises";

const stores = [
  ["comebuy-ncu", "27079"],
  ["wooden-house-waffle", "13272"],
  ["louisa-ncu", "30937"],
];
const base = "https://loctw-service-api.nidin.shop/shopper/v2";
const catalogs = {};

for (const [storeKey, storeId] of stores) {
  const [menuResponse, versionResponse] = await Promise.all([
    fetch(`${base}/store/${storeId}/onShelfMenu`),
    fetch(`${base}/store/${storeId}/onShelfMenuVer`),
  ]);
  if (!menuResponse.ok || !versionResponse.ok) {
    throw new Error(`Unable to read public menu for ${storeKey}`);
  }
  const { menu } = await menuResponse.json();
  const version = await versionResponse.json();
  const categories = menu.category_list_json;
  const products = menu.product_list_json;
  const itemIds = new Set();
  const items = [];

  for (const category of Object.values(categories.data).sort(
    (a, b) => a[categories.schema.sort] - b[categories.schema.sort],
  )) {
    if (!category[categories.schema.is_enable] || !category[categories.schema.is_visible]) continue;
    const categoryName = category[categories.schema.name];
    for (const productId of category[categories.schema.product_list] ?? []) {
      if (itemIds.has(productId)) continue;
      itemIds.add(productId);
      const product = products.data[String(productId)];
      if (!product || !product[products.schema.is_enable] || !product[products.schema.is_visible]) continue;
      const priceNtd = Number(product[products.schema.price]);
      if (!Number.isFinite(priceNtd) || priceNtd <= 0) continue;
      items.push({
        id: `${storeKey}-${productId}`,
        name: product[products.schema.name],
        category: categoryName,
        description: product[products.schema.description] || "",
        priceNtd,
        available: true,
        tag: "分店公開價",
      });
    }
  }
  catalogs[storeKey] = { source: `https://order.nidin.shop/menu/${storeId}`, updatedAt: version.version?.time ?? null, items };
}

const source = `// Generated from the stores' public NIDIN menu pages. Do not edit item arrays by hand.\nexport const NIDIN_MENUS = ${JSON.stringify(catalogs, null, 2)};\n`;
await writeFile(new URL("../src/nidin-menu-data.js", import.meta.url), source, "utf8");
for (const [store, catalog] of Object.entries(catalogs)) {
  console.log(`${store}: ${catalog.items.length} available items; menu updated ${catalog.updatedAt}`);
}
