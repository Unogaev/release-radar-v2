// Category names shown on the home page and in the Morning Edition.
import { pick, type Lang, type Localized } from "./lang";

const CATEGORY: Record<string, Localized> = {
  sneakers: { ru: "Кроссовки", en: "Sneakers", es: "Sneakers" },
  streetwear: { ru: "Streetwear", en: "Streetwear", es: "Streetwear" },
  watches: { ru: "Часы", en: "Watches", es: "Relojes" },
  luxury: { ru: "Luxury", en: "Luxury", es: "Lujo" },
  jewelry: { ru: "Украшения", en: "Jewelry", es: "Joyería" },
  technology: { ru: "Техника", en: "Tech", es: "Tecnología" },
  tech: { ru: "Техника", en: "Tech", es: "Tecnología" },
  gpu: { ru: "Видеокарты", en: "GPU", es: "Tarjetas gráficas" },
  cameras: { ru: "Камеры", en: "Cameras", es: "Cámaras" },
  gaming: { ru: "Игры", en: "Gaming", es: "Videojuegos" },
  cars: { ru: "Авто", en: "Cars", es: "Autos" },
  lego: { ru: "LEGO", en: "LEGO", es: "LEGO" },
  collectibles: { ru: "Коллекционное", en: "Collectibles", es: "Coleccionables" },
  fragrance: { ru: "Парфюмерия", en: "Fragrance", es: "Perfumes" },
  vintage: { ru: "Винтаж", en: "Vintage", es: "Vintage" },
};

export function categoryLabel(key: string, lang: Lang): string {
  const c = CATEGORY[key];
  return c ? pick(lang, c) : key;
}
