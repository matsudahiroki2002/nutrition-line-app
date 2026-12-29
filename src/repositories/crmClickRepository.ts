import { FieldValue } from "firebase-admin/firestore";
import { getDb } from "@/src/lib/firebaseAdmin";

// CRM配信（Colab の crm_reminder.ipynb）が作る配信の定義と、ボタンが押された記録
const CRM_CAMPAIGNS_COLLECTION = "crmCampaigns";
const CRM_CLICKS_COLLECTION = "crmClicks";
// 送信記録の ID が「配信の名前__LINEユーザーID」なので、名前に「__」は使えない
const CAMPAIGN_KEY_PATTERN = /^(?!.*__)[A-Za-z0-9_-]{1,64}$/;

// 登録した当日に届く結果メッセージ。配信の定義（crmCampaigns）は無いが、いつ押されたかを配信と同じ場所に残す
export const REGISTRATION_CAMPAIGN_KEY = "registration-day";
// リッチメニュー。配信ではないので、こちらも配信の定義は無い
export const RICH_MENU_CAMPAIGN_KEY = "rich-menu";

const KEYS_WITHOUT_CAMPAIGN = [REGISTRATION_CAMPAIGN_KEY, RICH_MENU_CAMPAIGN_KEY];

export function isValidCampaignKey(value: string): boolean {
  return CAMPAIGN_KEY_PATTERN.test(value);
}

export class CrmClickRepository {
  /**
   * 配信のリンクが押されたら1件記録する。押すたびに増える（クリック数と、押した人数の両方を後から数えられる）。
   * 実在しない配信の名前は記録しない（手で URL を書き換えた場合などのゴミを残さないため）。
   */
  async recordClick(params: {
    campaignKey: string;
    reportId: string;
    lineUserId: string | null;
    target: "pdf" | "purchase";
  }): Promise<boolean> {
    if (!isValidCampaignKey(params.campaignKey)) {
      return false;
    }

    const db = getDb();
    if (!KEYS_WITHOUT_CAMPAIGN.includes(params.campaignKey)) {
      const campaign = await db.collection(CRM_CAMPAIGNS_COLLECTION).doc(params.campaignKey).get();
      if (!campaign.exists) {
        return false;
      }
    }

    await db.collection(CRM_CLICKS_COLLECTION).add({
      campaignKey: params.campaignKey,
      reportId: params.reportId,
      lineUserId: params.lineUserId,
      target: params.target,
      clickedAt: FieldValue.serverTimestamp()
    });
    return true;
  }
}
