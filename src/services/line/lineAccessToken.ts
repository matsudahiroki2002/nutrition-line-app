import { env } from "@/src/lib/env";
import { publicEnv } from "@/src/lib/publicEnv";

/**
 * LIFF のアクセストークンから、押した本人の LINE ユーザーIDを取り出す。トークンが使えなければ null。
 * なぜ: 画面から送られたユーザーIDをそのまま信じると、他人のIDを送ってその人のレポートを開けてしまう。
 */
export async function resolveLineUserIdFromAccessToken(accessToken: string): Promise<string | null> {
  const baseUrl = env.LINE_API_BASE_URL.replace(/\/+$/, "");
  // LIFF ID は「LINEログインのチャネルID-文字列」
  const channelId = publicEnv.NEXT_PUBLIC_LIFF_ID.split("-")[0];
  if (!channelId) {
    throw new Error("NEXT_PUBLIC_LIFF_ID is required");
  }

  const verifyResponse = await fetch(
    `${baseUrl}/oauth2/v2.1/verify?access_token=${encodeURIComponent(accessToken)}`,
    { cache: "no-store" }
  );
  if (verifyResponse.status >= 500) {
    throw new Error("LINE token verification is unavailable");
  }
  if (!verifyResponse.ok) {
    return null;
  }

  // 別のサービス向けに発行されたトークンは受け付けない
  const verified = (await verifyResponse.json()) as { client_id?: string; expires_in?: number };
  if (verified.client_id !== channelId || !verified.expires_in || verified.expires_in <= 0) {
    return null;
  }

  const profileResponse = await fetch(`${baseUrl}/v2/profile`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store"
  });
  if (!profileResponse.ok) {
    throw new Error("LINE profile request failed");
  }

  const profile = (await profileResponse.json()) as { userId?: string };
  return profile.userId?.trim() || null;
}
