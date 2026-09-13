import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "./server/auth/cookies";

// Defense-in-depth only: a fast redirect for UX. It is NOT the authorization boundary —
// every server action/page below still re-checks the session against the database and
// re-derives access from memberships (see server/auth/*). UI/middleware hiding is not
// authorization, per CLAUDE.md.
export function middleware(request: NextRequest) {
  const hasSession = request.cookies.has(SESSION_COOKIE_NAME);
  if (!hasSession) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/facilitator/:path*", "/admin/:path*", "/cycle/:path*"],
};
