import { withFilter } from "@/lib/compose";
import type { FilterId } from "@/lib/filters";

export type Shot = { id: string; canvas: HTMLCanvasElement; url: string };
let n = 0;
export const makeShot = (canvas: HTMLCanvasElement): Shot => ({ id: `shot-${++n}`, canvas, url: canvas.toDataURL("image/jpeg", 0.86) });

const urls = new WeakMap<HTMLCanvasElement, string>();
/** The same photo in the chosen colours. The untouched photo is kept, so the filter can change later. */
export function tinted(shot: Shot, filter: FilterId): Shot {
  if (filter === "none") return shot;
  const cv = withFilter(shot.canvas, filter);
  let url = urls.get(cv);
  if (!url) urls.set(cv, (url = cv.toDataURL("image/jpeg", 0.86)));
  return { ...shot, url };
}
