// 購入リンク（ショップ側のページ）に UTM を付ける。
// なぜ: ショップ（Shopify）の分析で「LINE のレポートから来た人が、カート追加・会計画面・購入のどこまで進んだか」を
// PoC 別・レポート別に見られるようにするため。こちらのシステムに残るのは「購入リンクを押したか」までなので、
// その先はショップ側の記録と UTM で突き合わせるしかない。

export type PurchaseUtmMedium = "line" | "crm" | "web";

type PurchaseUtmParams = {
  reportId: string;
  campaignId?: string | null;
  medium: PurchaseUtmMedium;
  // CRM 配信のときの配信名（?c= の値）
  crmKey?: string | null;
  // CRM 配信のときの1位の栄養素。配信名（流れ・ステップ）と合わせて utm_term に入れる
  nutrient?: string | null;
};

const UTM_SOURCE = "line";
// campaignId が無い古いレポート用。ショップの分析で「PoC 不明」と分かる値にする
const UNKNOWN_CAMPAIGN = "unknown";

export function withPurchaseUtm(url: string, params: PurchaseUtmParams): string {
  if (!url) {
    return url;
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    // URL として読めないものは触らずに返す（リダイレクト自体を止めないため）
    return url;
  }

  const campaign = params.campaignId?.trim().toLowerCase() || UNKNOWN_CAMPAIGN;
  const values: Record<string, string> = {
    utm_source: UTM_SOURCE,
    utm_medium: params.medium,
    utm_campaign: campaign,
    utm_content: params.reportId
  };
  const crmKey = params.crmKey?.trim();
  if (crmKey) {
    values.utm_term = params.nutrient ? `${crmKey}.${params.nutrient}` : crmKey;
  }

  // 元の URL にすでに UTM があれば、それを優先して上書きしない（items など既存のパラメータも残す）
  for (const [key, value] of Object.entries(values)) {
    if (!parsed.searchParams.has(key)) {
      parsed.searchParams.set(key, value);
    }
  }

  return parsed.toString();
}
