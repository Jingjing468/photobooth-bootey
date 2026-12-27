import { LIMITS } from "@/lib/diary";
import { redraw } from "./diary";

export class Refused extends Error { constructor(public status: number, message: string) { super(message); } }

export async function readForm(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > LIMITS.bytes * LIMITS.photos) throw new Refused(413, "Those photos are too big. Please choose smaller ones.");
  return req.formData().catch(() => { throw new Refused(400, "Something was missing. Please try again."); });
}
export const words = (form: FormData, name: string, max: number, oneLine = true) => {
  const v = form.get(name);
  // eslint-disable-next-line no-control-regex
  const s = (typeof v === "string" ? v : "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim();
  if ([...s].length > max) throw new Refused(422, "That's a little too long. Please shorten it.");
  return oneLine ? s.replace(/\s+/g, " ") : s.replace(/\n{3,}/g, "\n\n");
};
export async function pictures(form: FormData, max: number) {
  const files = form.getAll("photo").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > max) throw new Refused(422, "That's too many photos.");
  if (files.some((f) => f.size > LIMITS.bytes)) throw new Refused(413, "Those photos are too big. Please choose smaller ones.");
  return Promise.all(files.map(async (f) => redraw(Buffer.from(await f.arrayBuffer())).catch(() => { throw new Refused(422, "One of those files couldn't be opened as a photo. Try a JPG or PNG."); })));
}
export const answer = (work: () => Promise<Response>) => work().catch((e) => {
  if (e instanceof Refused) return Response.json({ error: e.message }, { status: e.status });
  console.error(e);
  return Response.json({ error: "The diary couldn't be reached. Nothing was lost, please try again." }, { status: 500 });
});
