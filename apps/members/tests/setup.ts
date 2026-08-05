import { afterAll } from "vitest";
import { queryClient } from "../server/db/client";

afterAll(async () => {
  await queryClient.end();
});
