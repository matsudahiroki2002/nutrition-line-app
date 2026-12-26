import { NextResponse } from "next/server";
import { env } from "@/src/lib/env";
import { toCrmPurchaseLink } from "@/src/lib/crmPurchaseLink";
import { withPurchaseUtm } from "@/src/lib/purchaseUtm";
import { CrmClickRepository, REGISTRATION_CAMPAIGN_KEY } from "@/src/repositories/crmClickRepository";
import { ReportRepository } from "@/src/repositories/reportRepository";
import { isLineResultLinkTarget } from "@/src/services/line/lineFlexMessage";

type RouteContext = {
  params: Promise<{
    reportId: string;
    target: string;
  }>;
};

function resolveReportOpenUrl(
  target: "pdf" | "purchase",
  report: {
    resultPdfUrl: string;
    purchaseUrl: string;
  }
): string | null {
  if (target === "pdf") {
    return report.resultPdfUrl || null;
  }

  return report.purchaseUrl || env.PURCHASE_LINK_DEFAULT || null;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const { reportId, target } = await context.params;

    if (!isLineResultLinkTarget(target)) {
      return NextResponse.json({ ok: false, message: "invalid target" }, { status: 404 });
    }

    const reportRepository = new ReportRepository();
    const report = await reportRepository.findById(reportId);

    if (!report) {
      return NextResponse.json({ ok: false, message: "report not found" }, { status: 404 });
    }

    const resolvedUrl = resolveReportOpenUrl(target, report);
    if (!resolvedUrl) {
      return NextResponse.json({ ok: false, message: "destination URL is missing" }, { status: 409 });
    }

    // CRM配信のリンクには ?c=配信の名前 が付く。付いていないのは、登録した当日に届く結果メッセージのボタンだけ
    const campaignKey = new URL(request.url).searchParams.get("c")?.trim() ?? "";

    // 購入リンクだけ UTM を付ける（PDF は Storage の URL なので付けない）
    let destinationUrl = resolvedUrl;
    if (target === "purchase") {
      const link = campaignKey ? toCrmPurchaseLink(resolvedUrl) : { url: resolvedUrl, nutrient: null };
      destinationUrl = withPurchaseUtm(link.url, {
        reportId: report.id,
        campaignId: report.campaignId,
        medium: campaignKey ? "crm" : "line",
        crmKey: campaignKey,
        nutrient: link.nutrient
      });
    }

    // Tracking failure should not block the redirect from LINE.
    await Promise.allSettled([
      target === "pdf" ? reportRepository.markPdfClicked(report.id) : reportRepository.markUrlClicked(report.id),
      new CrmClickRepository().recordClick({
        campaignKey: campaignKey || REGISTRATION_CAMPAIGN_KEY,
        reportId: report.id,
        lineUserId: report.lineUserId ?? null,
        target
      })
    ]);

    return NextResponse.redirect(destinationUrl, 307);
  } catch (error) {
    const message = error instanceof Error ? error.message : "server error";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
