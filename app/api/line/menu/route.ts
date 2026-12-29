import { NextResponse } from "next/server";
import { z } from "zod";
import { RICH_MENU_CAMPAIGN_KEY } from "@/src/repositories/crmClickRepository";
import { ReportRepository } from "@/src/repositories/reportRepository";
import { resolveLineUserIdFromAccessToken } from "@/src/services/line/lineAccessToken";

const requestSchema = z.object({
  accessToken: z.string().min(1).max(4096),
  target: z.enum(["pdf", "purchase"])
});

export async function POST(request: Request) {
  try {
    const parsed = requestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ ok: false, reason: "invalid_request" }, { status: 400 });
    }

    const lineUserId = await resolveLineUserIdFromAccessToken(parsed.data.accessToken);
    if (!lineUserId) {
      return NextResponse.json({ ok: false, reason: "unauthorized" }, { status: 401 });
    }

    const report = await new ReportRepository().findLatestByLineUserId(lineUserId);
    if (!report) {
      return NextResponse.json({ ok: false, reason: "not_registered" }, { status: 404 });
    }

    // 配信のボタンと同じ入口を通し、押した記録・購入リンクの統一・UTM をそろえる
    return NextResponse.json({
      ok: true,
      url: `/api/line/reports/${encodeURIComponent(report.id)}/open/${parsed.data.target}?c=${RICH_MENU_CAMPAIGN_KEY}`
    });
  } catch (error) {
    console.error("rich menu open failed", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ ok: false, reason: "server_error" }, { status: 500 });
  }
}
