import { NextRequest, NextResponse } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "../../../../server/db/client";
import { contractAccessTokens, contractEvents, contracts, profiles } from "../../../../server/db/schema";
import { sha256 } from "../../../../server/contracts/core";
import { createSession } from "../../../../server/auth/session";
import { SESSION_COOKIE_NAME } from "../../../../server/auth/cookies";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: { token: string } }) {
  if (!/^[a-f0-9]{64}$/.test(params.token)) return NextResponse.redirect(new URL("/login?error=invalid", request.url));

  const access = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        id: contractAccessTokens.id,
        contractId: contractAccessTokens.contractId,
        profileId: contractAccessTokens.profileId,
        groupId: contracts.groupId,
      })
      .from(contractAccessTokens)
      .innerJoin(contracts, eq(contractAccessTokens.contractId, contracts.id))
      .innerJoin(profiles, eq(contractAccessTokens.profileId, profiles.id))
      .where(
        and(
          eq(contractAccessTokens.tokenHash, sha256(params.token)),
          isNull(contractAccessTokens.consumedAt),
          gt(contractAccessTokens.expiresAt, new Date()),
          eq(profiles.accessStatus, "active"),
        ),
      )
      .for("update")
      .limit(1);
    if (!row) return null;
    await tx.update(contractAccessTokens).set({ consumedAt: new Date() }).where(eq(contractAccessTokens.id, row.id));
    await tx.insert(contractEvents).values({ contractId: row.contractId, action: "cabinet_accessed" });
    return row;
  });

  if (!access) return NextResponse.redirect(new URL("/login?error=invalid", request.url));
  const sessionToken = await createSession(access.profileId);
  const response = NextResponse.redirect(new URL(`/cycle?group=${encodeURIComponent(access.groupId)}`, request.url));
  response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
