import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { getCurrentActor } from "../../../../../../../../../server/auth/current-actor";
import { requireManagedEnrollmentForAdmin } from "../../../../../../../../../server/admin/queries";
import { ForbiddenError, UnauthenticatedError } from "../../../../../../../../../server/auth/errors";
import { getWeeklyReportData } from "../../../../../../../../../server/reports/weeklyReportData";
import { WeeklyReportPdf } from "../../../../../../../../../server/reports/weeklyReportPdf";

// Node runtime, not edge — @react-pdf/renderer reads font files off disk (fs), which edge
// functions can't do. Not the default in this Next.js version's route handlers, so explicit.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { groupId: string; enrollmentId: string; submissionId: string } }
) {
  const actor = await getCurrentActor();
  if (!actor) return new NextResponse("Unauthorized", { status: 401 });

  try {
    await requireManagedEnrollmentForAdmin(actor, params.enrollmentId);
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) {
      return new NextResponse("Not found", { status: 404 });
    }
    throw err;
  }

  const data = await getWeeklyReportData(params.submissionId, params.enrollmentId);
  if (!data) return new NextResponse("Not found", { status: 404 });

  const buffer = await renderToBuffer(WeeklyReportPdf({ data }));
  const safeName = data.participantName.replace(/[^\p{L}\p{N}]+/gu, "-");
  const meetingLabel = data.meetingNumber ? `-vstrecha-${data.meetingNumber}` : "";

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeName}${meetingLabel}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
