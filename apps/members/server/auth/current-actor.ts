import { getActorByToken, type Actor } from "./session";
import { getSessionToken } from "./cookies";
import { UnauthenticatedError } from "./errors";

/** Resolves the current actor from the request's session cookie, or null if not signed in. */
export async function getCurrentActor(): Promise<Actor | null> {
  return getActorByToken(getSessionToken());
}

/** Same as getCurrentActor, but throws if there is no signed-in actor. */
export async function requireAuthenticated(): Promise<Actor> {
  const actor = await getCurrentActor();
  if (!actor) throw new UnauthenticatedError();
  return actor;
}
