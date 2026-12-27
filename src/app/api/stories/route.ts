import { LIMITS, SECTIONS, type Section } from "@/lib/diary";
import { addStory } from "@/lib/server/diary";
import { answer, pictures, readForm, Refused, words } from "@/lib/server/form";
import { fail, foreign, tooMany } from "@/lib/server/guard";

export const POST = (req: Request) => answer(async () => {
  if (foreign(req)) return fail(403, "Please use the form on the site.");
  if (await tooMany(req, "write", 20, 60)) return fail(429, "That's a lot of pages for one hour. Please come back a little later.");
  const form = await readForm(req);
  const section = String(form.get("section")) as Section, happenedOn = words(form, "happenedOn", 10);
  const story = { section, title: words(form, "title", LIMITS.title), body: words(form, "body", LIMITS.body, false), name: words(form, "name", LIMITS.name), happenedOn, share: form.get("visibility") === "public" };
  if (!SECTIONS.includes(section)) throw new Refused(422, "Please choose what kind of day it was.");
  if (!story.title) throw new Refused(422, "Your story needs a title.");
  if (story.body.length < 10) throw new Refused(422, "Write at least a line or two.");
  if (happenedOn && (!/^\d{4}-\d{2}-\d{2}$/.test(happenedOn) || Number.isNaN(Date.parse(happenedOn)))) throw new Refused(422, "That date doesn't look right.");
  if (story.share && form.get("agreed") !== "yes") throw new Refused(422, "Please check that everybody in the photos is happy to be shown.");
  return Response.json(await addStory(story, await pictures(form, LIMITS.photos)), { status: 201 });
});
