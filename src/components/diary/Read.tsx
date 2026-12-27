"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { entries, type Entry } from "@/content/diary";
import { SECTION_NAMES, type Letter, type Status, type Story } from "@/lib/diary";
import { useLang } from "@/lib/i18n";
import { LAYOUTS } from "@/lib/layouts";
import { ask, dropMine, json, useMine } from "@/lib/mine";
import { Plate, ShareLink, Snap, useDay } from "./bits";

const Back = () => { const { t } = useLang(); return <p><Link href="/stories" className="d-link">{t("The Bootey Diaries")}</Link></p>; };
function More({ not }: { not: string }) {
  const { t } = useLang();
  const at = entries.findIndex((e) => e.slug === not), next = [1, 2].map((i) => entries[(at + i + entries.length) % entries.length]);
  return <aside className="more"><h2 className="d-pen">{t("Turn the page")}</h2><ul>{next.map((e) => <li key={e.slug}><Link href={`/stories/${e.slug}`} className="d-h3">{t(e.title)}</Link></li>)}</ul></aside>;
}

export function ReadEntry({ e }: { e: Entry }) {
  const { t } = useLang();
  return (
    <main id="main" className="d-page d-page-wide"><Back />
      <article className={`story ${e.image.h > e.image.w ? "" : "story-wide"}`}>
        <div className="story-art"><Plate image={e.image} /></div>
        <div className="story-text">
          <h1 className="d-h1">{t(e.title)}</h1>
          <p className="d-lead dropcap mt-7">{t(e.intro)}</p>
          {e.body.map((b) => <p key={b} className="mt-5">{t(b)}</p>)}
          {e.quote && <blockquote className="d-quote">{t(e.quote)}</blockquote>}
          <div className="mt-8 flex flex-wrap items-start gap-x-7 gap-y-4">{e.link && <Link href={e.link.href} className="d-link">{t(e.link.label)}</Link>}<ShareLink path={`/stories/${e.slug}`} title={t(e.title)} /></div>
        </div>
      </article>
      {e.frames && <ul className="frame-row">{e.frames.map((f) => <li key={f}><Link href={`/studio?frame=${f}`}><img src={`/frames/small/${f}.webp`} alt="" loading="lazy" /><span>{t(LAYOUTS[f].name)}</span></Link></li>)}</ul>}
      <More not={e.slug} />
    </main>
  );
}

export function ReadStory({ s, link }: { s: Story; link: string }) {
  const { t } = useLang();
  const day = useDay();
  const [first, ...others] = s.photos;
  const alt = (n: number) => t("Photo {n} from “{title}”", { n, title: s.title });
  return (
    <main id="main" className="d-page d-page-wide"><Back />
      {s.status !== "published" && <p className="private-note">{t(s.status === "pending" ? "The studio hasn't read this page yet. For now, only people with this link can open it." : "This page is private. Only people with this link can open it.")}</p>}
      <article className={`story ${!first ? "story-plain" : first.h > first.w ? "" : "story-wide"}`}>
        {first && <div className="story-art"><Snap photo={first} alt={alt(1)} /></div>}
        <div className="story-text">
          <h1 className="d-h1">{s.title}</h1>
          <p className="d-small mt-4">{[t(SECTION_NAMES[s.section]), s.happenedOn && day(s.happenedOn)].filter(Boolean).join(", ")}</p>
          <div className="mt-6 whitespace-pre-wrap break-words">{s.body}</div>
          {s.name && <p className="d-pen mt-6">{s.name}</p>}
          <div className="mt-8"><ShareLink path={link} title={s.title} /></div>
        </div>
      </article>
      {others.length > 0 && <div className="story-rest">{others.map((p, i) => <Snap key={p.src} photo={p} alt={alt(i + 2)} />)}</div>}
      <Owner s={s} />
      <More not={s.id} />
    </main>
  );
}

/** Only shows in the browser that wrote the page. */
function Owner({ s }: { s: Story }) {
  const { t } = useLang();
  const router = useRouter();
  const m = useMine().find((x) => x.id === s.id);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [step, setStep] = useState<"" | "share" | "delete">("");
  if (!m) return null;
  const share = async (on: boolean) => {
    setBusy(true); setError("");
    const r = await ask<{ status: Status }>(`/api/stories/${s.id}`, json("PATCH", { share: on, agreed: on }, m.owner));
    setBusy(false); setStep("");
    if (r.data) { router.replace(`/stories/${s.id}?key=${m.key}`); router.refresh(); } else setError(r.error);
  };
  const remove = async () => {
    setBusy(true); setError("");
    const r = await ask(`/api/stories/${s.id}`, json("DELETE", undefined, m.owner));
    if (r.data) { dropMine(s.id); router.replace("/stories"); router.refresh(); } else { setError(r.error!); setBusy(false); }
  };
  return (
    <section className="mine"><h2 className="d-h3">{t("This page is yours")}</h2>
      {s.status === "declined" && <p className="mt-2">{t("The studio read this page and didn't publish it. It's still private.")}</p>}
      {step === "" ? <div className="mt-3 flex flex-wrap gap-x-7 gap-y-2">
        {s.status === "private" || s.status === "declined" ? <button className="d-link" onClick={() => setStep("share")}>{t("Ask to publish it")}</button> : <button className="d-link" disabled={busy} onClick={() => share(false)}>{t("Make it private")}</button>}
        <button className="d-link" onClick={() => setStep("delete")}>{t("Delete it")}</button></div>
        : <div className="mt-3"><p>{t(step === "share" ? "Is everybody in these photos happy to be shown? The studio reads the page before it's published." : "This deletes the page and its photos for good.")}</p>
          <div className="mt-4 flex flex-wrap items-center gap-6"><button className="d-btn" disabled={busy} onClick={() => (step === "share" ? share(true) : remove())}>{t(step === "share" ? "Yes, send it" : "Yes, delete it for good")}</button><button className="d-link" disabled={busy} onClick={() => setStep("")}>{t("Cancel")}</button></div></div>}
      {error && <p role="alert" className="d-error mt-3">{t(error)}</p>}
    </section>
  );
}

export function ReadLetter({ l }: { l: Letter }) {
  const { t } = useLang();
  const day = useDay();
  const [open, setOpen] = useState(false);
  return (
    <main id="main" className="d-page">
      {!open ? (
        <div className="sealed"><h1 className="d-h1">{t("A letter for {name}", { name: l.to })}</h1>
          <button onClick={() => setOpen(true)} className="sealed-env"><img src="/art/love-letter.webp" alt="" width={633} height={428} /><span className="d-btn">{t("Open the letter")}</span></button></div>
      ) : (
        <article className="opened" ref={(el) => el?.focus()} tabIndex={-1}>
          {l.photo && <div className="opened-photo"><i className="d-tape" /><Snap photo={l.photo} alt={t("The photo tucked into this letter")} /></div>}
          <div className="opened-words"><p className="d-small">{day(l.createdAt)}</p><h1 className="opened-to">{t("Dear {name},", { name: l.to })}</h1><div className="opened-body">{l.body}</div>{l.from && <p className="opened-to mt-6">{l.from}</p>}</div>
        </article>
      )}
      <p className="d-small mt-12 text-center">{t("Only people with this link can read this letter.")} <Link href="/letters/new" className="underline underline-offset-4">{t("Write one of your own")}</Link></p>
    </main>
  );
}
