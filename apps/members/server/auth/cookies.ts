import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "fg_session";

/** Only callable from a Server Action or Route Handler. */
export function setSessionCookie(token: string) {
  cookies().set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
}

/** Only callable from a Server Action or Route Handler. */
export function clearSessionCookie() {
  cookies().delete(SESSION_COOKIE_NAME);
}

/** Callable from Server Components, Server Actions, or Route Handlers. */
export function getSessionToken(): string | undefined {
  return cookies().get(SESSION_COOKIE_NAME)?.value;
}
