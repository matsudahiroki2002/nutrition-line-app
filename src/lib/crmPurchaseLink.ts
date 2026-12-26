// CRM配信の購入リンクを、最新の価格のページ・1位の商品だけにそろえる。
// なぜ: レポートに保存された購入リンクは、受診した時期によって価格の違うページを指している。
// 保存済みの値は印刷したレポートのQRと対になっているので書き換えず、配信から開くときだけ差し替える。

const SHOP_HOST = "nutrition-jpn.com";
const CRM_PURCHASE_PATH = "/pages/ume-subscription";

export type Nutrient = "vitb" | "zinc" | "omega" | "vitd" | "iron" | "coq10";

// 同じ商品に、単品用・定期用など複数の ID がある。どれで保存されていても単品用にそろえる（定期の価格はページ側で付く）
const PRODUCTS: { nutrient: Nutrient; variantId: string; aliases: string[] }[] = [
  { nutrient: "vitb", variantId: "43456651591782", aliases: ["42836121288806", "46824611774566"] },
  { nutrient: "zinc", variantId: "43456652116070", aliases: ["42836103561318"] },
  { nutrient: "omega", variantId: "43456651755622", aliases: ["42836119093350"] },
  { nutrient: "vitd", variantId: "43456652148838", aliases: ["42835651788902"] },
  { nutrient: "iron", variantId: "43456651821158", aliases: ["42836113981542"] },
  { nutrient: "coq10", variantId: "43456651853926", aliases: ["42836110508134"] }
];

export type CrmPurchaseLink = {
  url: string;
  nutrient: Nutrient | null;
};

export function toCrmPurchaseLink(purchaseUrl: string): CrmPurchaseLink {
  const unchanged: CrmPurchaseLink = { url: purchaseUrl, nutrient: null };

  let parsed: URL;
  try {
    parsed = new URL(purchaseUrl);
  } catch {
    return unchanged;
  }

  // 商品は「商品ID:個数」をカンマでつないだもの。先頭が1位
  const firstVariantId = parsed.searchParams.get("items")?.split(",")[0]?.split(":")[0]?.trim();
  if (parsed.hostname !== SHOP_HOST || !parsed.pathname.startsWith("/pages/") || !firstVariantId) {
    return unchanged;
  }

  const product = PRODUCTS.find(({ variantId, aliases }) => variantId === firstVariantId || aliases.includes(firstVariantId));
  // 知らない商品は、商品を取り違えないよう元のリンクのまま開く
  if (!product) {
    return unchanged;
  }

  return {
    url: `https://${SHOP_HOST}${CRM_PURCHASE_PATH}?items=${encodeURIComponent(`${product.variantId}:1`)}`,
    nutrient: product.nutrient
  };
}
