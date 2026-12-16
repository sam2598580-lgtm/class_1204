import { mkdir, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NIDIN_MENUS } from "../src/nidin-menu-data.js";

const outputRoot = resolve(fileURLToPath(new URL("../assets/", import.meta.url)));
const ncuFood = "https://sites.google.com/view/ncufood";
const photoGroups = [
  {
    page: `${ncuFood}/校外/宵夜街`,
    ids: ["moon-kitchen", "curry-teacher", "manny-kitchen", "manshiki", "one-pot", "cantonese-rice-roll", "alley-noodle", "tianjia-beef", "corner-tea", "yuanxing", "backgate-stew", "laodie-tofu", "bi-daye", "sha-shifu"],
  },
  {
    page: `${ncuFood}/校外/後門`,
    ids: ["lost-italian", "amiling", "mido", "shipang", "shijian", "daddys", "bafang-central", "shuangxiang-don"],
  },
  {
    page: `${ncuFood}/飲料店`,
    ids: ["wangzhexiang", "tea-painting", "licheng-drink", "shack-tea", "wooden-house-waffle"],
  },
];

const nidinStores = [
  { id: "comebuy-ncu", nidinId: "27079" },
  { id: "louisa-ncu", nidinId: "30937" },
];

function imageExtension(contentType, url) {
  const type = (contentType || "").split(";")[0].trim().toLowerCase();
  if (type === "image/jpeg") return ".jpg";
  if (type === "image/png") return ".png";
  if (type === "image/webp") return ".webp";
  if (type === "image/avif") return ".avif";
  return extname(new URL(url).pathname) || ".jpg";
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!response.ok) throw new Error(`Could not read ${url}: HTTP ${response.status}`);
  return response.json();
}

async function downloadImage(url, relativeStem) {
  const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!response.ok) throw new Error(`Could not download ${url}: HTTP ${response.status}`);
  const extension = imageExtension(response.headers.get("content-type"), url);
  const relativePath = `${relativeStem}${extension}`;
  const bytes = Buffer.from(await response.arrayBuffer());
  const destination = resolve(outputRoot, relativePath);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, bytes);
  return relativePath.replaceAll("\\", "/");
}

const storePhotos = {};
for (const group of photoGroups) {
  const response = await fetch(group.page, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!response.ok) throw new Error(`Could not read public photo directory ${group.page}: HTTP ${response.status}`);
  const html = await response.text();
  const imageUrls = [...html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map((match) => new URL(match[1], group.page).href);
  if (imageUrls.length < group.ids.length) throw new Error(`Expected ${group.ids.length} photos at ${group.page}, found ${imageUrls.length}`);
  for (let index = 0; index < group.ids.length; index += 1) {
    const id = group.ids[index];
    const photoUrl = await downloadImage(imageUrls[index], `stores/${id}`);
    storePhotos[id] = { photoUrl: `assets/${photoUrl}` };
  }
}

const apiBase = "https://loctw-service-api.nidin.shop/shopper/v2";
const menuPhotos = {};
for (const store of nidinStores) {
  const info = await fetchJson(`${apiBase}/store/${store.nidinId}/info`);
  const storePhotoUrl = info.brand_photo || info.image;
  if (storePhotoUrl) {
    const photoUrl = await downloadImage(storePhotoUrl, `stores/${store.id}`);
    storePhotos[store.id] = { photoUrl: `assets/${photoUrl}` };
  }

  const imageData = await fetchJson(`${apiBase}/store/${store.nidinId}/productImages`);
  for (const item of NIDIN_MENUS[store.id].items) {
    const itemId = item.id.split("-").at(-1);
    const imageUrl = imageData.product_list?.[itemId]?.main_image?.url;
    if (!imageUrl) continue;
    const photoUrl = await downloadImage(imageUrl, `menus/${store.id}/${itemId}`);
    menuPhotos[item.id] = `assets/${photoUrl}`;
  }
}

await writeFile(fileURLToPath(new URL("../src/store-photo-data.js", import.meta.url)), `// Locally hosted photos from the linked public store directories.\nexport const STORE_PHOTOS = ${JSON.stringify(storePhotos, null, 2)};\n`);
await writeFile(fileURLToPath(new URL("../src/menu-photo-data.js", import.meta.url)), `// Locally hosted product photos from the stores' public NIDIN menus.\nexport const MENU_PHOTOS = ${JSON.stringify(menuPhotos, null, 2)};\n`);
console.log(`Downloaded ${Object.keys(storePhotos).length} store photos and ${Object.keys(menuPhotos).length} product photos.`);
