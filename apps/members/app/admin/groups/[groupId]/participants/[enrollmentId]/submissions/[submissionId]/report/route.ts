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
  const meetingLabel = data.meetingNumber ? `-vstrecha-${data.meetingNumber}` : "";

  // HTTP header values must be Latin-1/ASCII bytes — every real participant here has a Cyrillic
  // name, so the old `filename="Дархан.pdf"` blew up inside undici's Response constructor
  // (ByteString conversion) before a single byte reached the browser, which just showed a bare
  // "page unavailable" with no useful signal. `filename` stays a plain-ASCII fallback for old
  // clients; `filename*` (RFC 5987/6266, percent-encoded UTF-8) carries the real Cyrillic name
  // for every modern browser.
  const asciiFallback = `otchet${meetingLabel}.pdf`;
  const fullFilename = `${data.participantName}${data.meetingNumber ? ` встреча ${data.meetingNumber}` : ""}.pdf`;

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(fullFilename)}`,
      "Cache-Control": "no-store",
    },
  });
}
