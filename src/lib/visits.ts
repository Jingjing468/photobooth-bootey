/** people: different browsers. players: those who finished taking photos. shoots and kept: how many times. */
export type Count = { people: number; players: number; shoots: number; kept: number };
export type Visits = { now: number; today: Count; week: Count; month: Count; all: Count; days: { day: string; people: number; players: number }[] };

const KEY = "bootey-visitor";
let spare = "";
/** A random number for this browser, so one person isn't counted twice. "off" on the admin's own. */
function visitor() {
  try {
    const old = localStorage.getItem(KEY);
    if (old) return old;
    const id = crypto.getRandomValues(new Uint32Array(4)).join("-");
    localStorage.setItem(KEY, id);
    return id;
  } catch { return (spare ||= `${Math.random()}`.slice(2) + Date.now()); }
}
const send = (id: string, what: string) => fetch("/api/visits", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ id, what }) });
/** Never gets in anybody's way: when it fails, nothing happens. */
export function count(what: "here" | "shoot" | "keep") {
  try { const id = visitor(); if (id !== "off") send(id, what).catch(() => {}); } catch { /* not counted */ }
}
/** Called once the admin is signed in: this browser isn't a visitor. */
export async function dontCount() {
  try {
    const id = localStorage.getItem(KEY);
    if (id === "off") return;
    if (id && !(await send(id, "mine")).ok) return;
    localStorage.setItem(KEY, "off");
  } catch { /* the admin is counted as a visitor, no harm done */ }
}
