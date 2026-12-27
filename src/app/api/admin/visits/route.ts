import { answer } from "@/lib/server/form";
import { fail, isAdmin } from "@/lib/server/guard";
import { visits } from "@/lib/server/visits";
export const GET = () => answer(async () => ((await isAdmin()) ? Response.json(await visits(), { headers: { "cache-control": "no-store" } }) : fail(401, "Please sign in again.")));
