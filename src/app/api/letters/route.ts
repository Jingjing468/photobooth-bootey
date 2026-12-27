import { LIMITS } from "@/lib/diary";
import { addLetter } from "@/lib/server/diary";
import { answer, pictures, readForm, Refused, words } from "@/lib/server/form";
import { fail, foreign, tooMany } from "@/lib/server/guard";

export const POST = (req: Request) => answer(async () => {
  if (foreign(req)) return fail(403, "Please use the form on the site.");
  if (await tooMany(req, "write", 20, 60)) return fail(429, "That's a lot of pages for one hour. Please come back a little later.");
  const form = await readForm(req);
  const letter = { to: words(form, "to", LIMITS.name), from: words(form, "from", LIMITS.name), body: words(form, "body", LIMITS.letter, false) };
  if (!letter.to) throw new Refused(422, "Who is this letter for?");
  if (!letter.body) throw new Refused(422, "The letter is still empty.");
  const [photo] = await pictures(form, 1);
  return Response.json(await addLetter(letter, photo ?? null), { status: 201 });
});
