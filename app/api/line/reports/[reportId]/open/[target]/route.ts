import { NextResponse } from "next/server";
import { env } from "@/src/lib/env";
import { CrmClickRepository } from "@/src/repositories/crmClickRepository";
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

    const destinationUrl = resolveReportOpenUrl(target, report);
    if (!destinationUrl) {
      return NextResponse.json({ ok: false, message: "destination URL is missing" }, { status: 409 });
    }

    // CRM配信のリンクには ?c=配信の名前 が付く。どの配信で押されたかを残す
    const campaignKey = new URL(request.url).searchParams.get("c")?.trim() ?? "";

    // Tracking failure should not block the redirect from LINE.
    await Promise.allSettled([
      target === "pdf" ? reportRepository.markPdfClicked(report.id) : reportRepository.markUrlClicked(report.id),
      campaignKey
        ? new CrmClickRepository().recordClick({
            campaignKey,
            reportId: report.id,
            lineUserId: report.lineUserId ?? null,
            target
          })
        : Promise.resolve(false)
    ]);

    return NextResponse.redirect(destinationUrl, 307);
  } catch (error) {
    const message = error instanceof Error ? error.message : "server error";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
