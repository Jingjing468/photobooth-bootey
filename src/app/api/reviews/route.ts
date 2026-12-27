import { LIMITS } from "@/lib/diary";
import { addReview } from "@/lib/server/diary";
import { answer, readForm, Refused, words } from "@/lib/server/form";
import { fail, foreign, tooMany } from "@/lib/server/guard";

export const POST = (req: Request) => answer(async () => {
  if (foreign(req)) return fail(403, "Please use the form on the site.");
  if (await tooMany(req, "review", 5, 60)) return fail(429, "That's a lot of reviews for one hour. Please come back a little later.");
  const form = await readForm(req), hearts = Number(form.get("hearts"));
  const review = { name: words(form, "name", LIMITS.name), body: words(form, "body", LIMITS.review, false), hearts };
  if (!Number.isInteger(hearts) || hearts < 1 || hearts > 5) throw new Refused(422, "Tap the hearts to choose how many.");
  if (review.body.length < 3) throw new Refused(422, "Write a few words first.");
  return Response.json(await addReview(review), { status: 201 });
});
