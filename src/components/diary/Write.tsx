"use client";
import { ImagePlus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { LIMITS, SECTION_NAMES, SECTIONS, type Section } from "@/lib/diary";
import { useLang } from "@/lib/i18n";
import { addMine, ask, pathOf, type Mine as Item } from "@/lib/mine";
import { usePhotos } from "@/lib/usePhotos";
import { ShareLink } from "./bits";
import { Mine } from "./Mine";

type Pic = { id: string; blob: Blob; url: string };

/** Made smaller here, so it sends quickly and the place it was taken never leaves the phone. */
async function shrink(blob: Blob): Promise<Blob> {
  try {
    const b = await createImageBitmap(blob), k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = document.createElement("canvas");
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close();
    let small: Blob | null = null;
    // three photos have to fit in one 4.5 MB parcel, the most Vercel accepts
    for (const q of [0.9, 0.8, 0.65, 0.5]) { small = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", q)); if (!small || small.size < 1_350_000) break; }
    return small ?? blob;
  } catch { return blob; }
}

function Photos({ pics, set, max }: { pics: Pic[]; set: (f: (p: Pic[]) => Pic[]) => void; max: number }) {
  const { t } = useLang();
  const { photos } = usePhotos();
  const [note, setNote] = useState("");
  const all = useRef(pics); all.current = pics;
  useEffect(() => () => all.current.forEach((p) => URL.revokeObjectURL(p.url)), []);
  const drop = (id: string) => set((l) => l.filter((p) => { if (p.id === id) URL.revokeObjectURL(p.url); return p.id !== id; }));
  const add = async (list: { id: string; blob: Blob }[]) => {
    const good = list.filter((f) => f.blob.type.startsWith("image/")), room = max - pics.length;
    setNote(good.length < list.length ? "Only photos can go here." : good.length > room ? "That's as many photos as fit on this page." : "");
    const made = await Promise.all(good.slice(0, room).map(async (f) => { const blob = await shrink(f.blob); return { id: f.id, blob, url: URL.createObjectURL(blob) }; }));
    set((l) => [...l, ...made.filter((m) => !l.some((p) => p.id === m.id))].slice(0, max));
  };
  return (
    <fieldset>
      <legend className="d-label">{t(max > 1 ? "Photos, up to three" : "A photo to go with it")}</legend>
      <div className="mt-3 flex flex-wrap items-start gap-5">
        {pics.map((p, i) => (
          <span key={p.id} className="picked" style={{ rotate: `${[-2, 1.5, -1][i]}deg` }}><img src={p.url} alt={t("Photo {n}", { n: i + 1 })} /><button type="button" onClick={() => drop(p.id)} aria-label={t("Remove photo {n}", { n: i + 1 })}><X size={16} /></button></span>
        ))}
        {pics.length < max && (
          <label className="pick"><ImagePlus size={22} /><span>{t("Choose from this device")}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} className="sr-only" onChange={(e) => { add([...(e.target.files ?? [])].map((blob) => ({ id: crypto.randomUUID?.() ?? `${Date.now()}${blob.name}`, blob }))); e.target.value = ""; }} />
          </label>
        )}
      </div>
      {!!photos?.length && <div className="mt-5"><p className="d-small">{t("Or take one from your gallery:")}</p>
        <ul className="mine-strip">{photos.slice(0, 24).map((p, i) => { const on = pics.some((q) => q.id === p.id); return (
          <li key={p.id}><button type="button" aria-pressed={on} aria-label={p.caption || t("Print {n} from your gallery", { n: i + 1 })} onClick={() => (on ? drop(p.id) : add([p]))}><img src={p.url} alt="" /></button></li>); })}</ul></div>}
      {note && <p role="status" className="d-error mt-2">{t(note)}</p>}
    </fieldset>
  );
}

/** Shared by both forms: sends the words and photos, remembers the keys, and shows what happened. */
function useSend(kind: Item["kind"]) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [done, setDone] = useState<{ m: Item; kept: boolean } | null>(null);
  const send = async (form: FormData, pics: Pic[], title: string) => {
    setBusy(true); setError("");
    form.delete("photo");
    pics.forEach((p, i) => form.append("photo", p.blob, `${i}.jpg`));
    const r = await ask<{ id?: string; token?: string; key?: string; owner: string }>(kind === "letter" ? "/api/letters" : "/api/stories", { method: "POST", body: form });
    setBusy(false);
    if (r.data) { const m: Item = { kind, id: (r.data.id ?? r.data.token)!, key: r.data.key ?? "", owner: r.data.owner, title }; setDone({ m, kept: addMine(m) }); scrollTo({ top: 0, behavior: "smooth" }); } else setError(r.error!);
  };
  return { busy, error, done, setDone, send };
}
function Done({ title, text, m, kept, again }: { title: string; text: string; m: Item; kept: boolean; again: () => void }) {
  const { t } = useLang();
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus(), []);
  return (
    <div className="max-w-xl">
      <h1 ref={head} tabIndex={-1} className="d-h1 outline-none">{t(title)}</h1>
      <p className="d-lead mt-5">{t(text)}</p>
      <input readOnly aria-label={t("The private link")} value={new URL(pathOf(m), location.origin).href} onFocus={(e) => e.target.select()} className="d-input mt-6" />
      <div className="mt-5 flex flex-wrap items-start gap-x-7 gap-y-4"><ShareLink path={pathOf(m)} title={m.title} label="Copy or share link" /><Link href={pathOf(m)} className="d-link">{t("Open it")}</Link><button type="button" className="d-link" onClick={again}>{t("Write another")}</button></div>
      <p className="d-small mt-6">{t(kept ? "This browser remembers it, so you can delete it from this page later." : "This browser won't remember it, so please copy the link now. Without it, the page can't be opened again.")}</p>
    </div>
  );
}

export function ShareStory({ start }: { start?: Section }) {
  const { t } = useLang();
  const [pics, setPics] = useState<Pic[]>([]), [open, setOpen] = useState(false);
  const { busy, error, done, setDone, send } = useSend("story");
  const [wasOpen, setWasOpen] = useState(false);
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); setWasOpen(open); send(f, pics, String(f.get("title")).trim()); };
  if (done) return <main id="main" className="d-page"><Done {...done} title={wasOpen ? "Your story is on its way" : "Your page is safely put away"} text={wasOpen ? "Somebody at the studio will read it first. Until then, only people with this link can open it." : "It's private. Only people you give this link to can open it."} again={() => { setDone(null); setPics([]); setOpen(false); }} /><Mine kind="story" /></main>;
  return (
    <main id="main" className="d-page">
      <h1 className="d-h1">{t("Share your story")}</h1>
      <p className="d-pen mt-3">{t("Start with who was laughing.")}</p>
      <form onSubmit={submit} className="d-form">
        <fieldset>
          <legend className="d-label">{t("What kind of day was it?")}</legend>
          <div className="mt-2 flex flex-wrap gap-x-7 gap-y-1">{SECTIONS.map((s) => <label key={s} className="choice"><input type="radio" name="section" value={s} defaultChecked={s === (start ?? "everyday")} /><span>{t(SECTION_NAMES[s])}</span></label>)}</div>
        </fieldset>
        <label className="d-label">{t("Title")}<input name="title" required maxLength={LIMITS.title} className="d-line d-line-big" /></label>
        <label className="d-label">{t("Your story")}<textarea name="body" required minLength={10} maxLength={LIMITS.body} rows={9} className="d-ruled" /></label>
        <div className="grid gap-8 sm:grid-cols-2">
          <label className="d-label">{t("Name to show (you can leave it empty)")}<input name="name" maxLength={LIMITS.name} autoComplete="nickname" className="d-line" /></label>
          <label className="d-label">{t("When it happened (you can leave it empty)")}<input name="happenedOn" type="date" className="d-line" /></label>
        </div>
        <Photos pics={pics} set={setPics} max={LIMITS.photos} />
        <fieldset>
          <legend className="d-label">{t("Who can read it?")}</legend>
          <label className="choice mt-2"><input type="radio" name="visibility" value="private" checked={!open} onChange={() => setOpen(false)} /><span>{t("Only people I give the link to")}</span></label>
          <label className="choice"><input type="radio" name="visibility" value="public" checked={open} onChange={() => setOpen(true)} /><span>{t("Everybody, once the studio has read it")}</span></label>
          {open && <label className="choice mt-3"><input type="checkbox" name="agreed" value="yes" required /><span>{t("Everybody in these photos is happy to be shown here.")}</span></label>}
        </fieldset>
        <div>
          <p className="d-small max-w-lg">{t("Your words and the photos you add here are sent to the studio's server and kept there until you delete them. The rest of your gallery stays on this device.")}</p>
          {error && <p role="alert" className="d-error mt-4">{t(error)}</p>}
          <button className="d-btn mt-5" disabled={busy}>{t(busy ? "Putting it in the diary…" : open ? "Send it to the studio" : "Keep it privately")}</button>
        </div>
      </form>
      <Mine kind="story" />
    </main>
  );
}

export function WriteLetter() {
  const { t } = useLang();
  const [pics, setPics] = useState<Pic[]>([]);
  const { busy, error, done, setDone, send } = useSend("letter");
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); send(f, pics, String(f.get("to")).trim()); };
  if (done) return <main id="main" className="d-page"><Done {...done} title="Your letter is sealed" text="Give this link to the person it's for. Anybody who has the link can open the letter, so send it only to them." again={() => { setDone(null); setPics([]); }} /><Mine kind="letter" /></main>;
  return (
    <main id="main" className="d-page">
      <h1 className="d-h1">{t("Write a memory letter")}</h1>
      <p className="d-pen mt-3">{t("Tuck a photo inside and send it to one person.")}</p>
      <form onSubmit={submit} className="d-form">
        <label className="d-label">{t("Who is it for?")}<input name="to" required maxLength={LIMITS.name} className="d-line d-line-big" /></label>
        <label className="d-label">{t("Your letter")}<textarea name="body" required maxLength={LIMITS.letter} rows={10} className="d-ruled" /></label>
        <label className="d-label sm:max-w-xs">{t("Signed (you can leave it empty)")}<input name="from" maxLength={LIMITS.name} className="d-line" /></label>
        <Photos pics={pics} set={setPics} max={1} />
        <div>
          <p className="d-small max-w-lg">{t("The letter and its photo are kept on the studio's server until you delete them. They're never shown in the diary.")}</p>
          {error && <p role="alert" className="d-error mt-4">{t(error)}</p>}
          <button className="d-btn mt-5" disabled={busy}>{t(busy ? "Sealing the envelope…" : "Seal the letter")}</button>
        </div>
      </form>
      <Mine kind="letter" />
    </main>
  );
}
