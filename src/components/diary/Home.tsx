"use client";
import { Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { entries, type Entry } from "@/content/diary";
import { CATEGORIES, OCCASIONS, SECTION_NAMES, type Category, type Story } from "@/lib/diary";
import { useLang } from "@/lib/i18n";
import { useMine } from "@/lib/mine";
import { Plate, Snap, useDay } from "./bits";

const only = (c: Entry["category"]) => entries.filter((e) => e.category === c);
const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, s.lastIndexOf(" ", n) > n / 2 ? s.lastIndexOf(" ", n) : n)}…` : s);

export function Masthead({ category, q }: { category?: Category; q: string }) {
  const { t } = useLang();
  const small = !!category || !!q;
  const to = (c?: string) => { const p = new URLSearchParams({ ...(c && { section: c }), ...(q && { q }) }).toString(); return `/stories${p && `?${p}`}`; };
  return (
    <header className={`mast ${small ? "mast-small" : ""}`}>
      <h1 className="mast-title"><Link href="/stories">{t("The Bootey Diaries")}</Link></h1>
      {!small && <p className="mast-sub">{t("Behind every photograph, there's a little story worth telling.")}</p>}
      <div className="mast-index">
        <nav aria-label={t("Kinds of stories")}><ul>
          <li><Link href={to()} scroll={false} aria-current={category ? undefined : "page"}>{t("Everything")}</Link></li>
          {CATEGORIES.map(([id, name]) => <li key={id}><Link href={to(id)} scroll={false} aria-current={category === id ? "page" : undefined}>{t(name)}</Link></li>)}
        </ul></nav>
        <Form action="/stories" scroll={false} role="search" className="mast-search">
          {category && <input type="hidden" name="section" value={category} />}
          <input key={q} type="search" name="q" defaultValue={q} maxLength={80} aria-label={t("Search the diary")} placeholder={t("Search the diary")} />
          <button aria-label={t("Search")}><Search size={18} /></button>
        </Form>
      </div>
    </header>
  );
}

function Byline({ s }: { s: Story }) {
  const { t } = useLang();
  const day = useDay();
  return <p className="d-small mt-2">{[t(SECTION_NAMES[s.section]), s.name, s.happenedOn && day(s.happenedOn)].filter(Boolean).join(", ")}</p>;
}
/** One visitor's story: a pasted photo, or a torn-out note when there isn't one. */
function Pasted({ s }: { s: Story }) {
  return (
    <article className="pasted">
      <Link href={`/stories/${s.id}`}>
        {s.photos[0] ? <Snap photo={s.photos[0]} alt="" /> : <span className="note" aria-hidden>{short(s.body, 190)}</span>}
        <h3 className="d-h3 mt-4">{s.title}</h3>
      </Link>
      {s.photos[0] && <p className="mt-2">{short(s.body, 150)}</p>}
      <Byline s={s} />
    </article>
  );
}

export function Results({ category, q, stories, own }: { category?: Category; q: string; stories: Story[]; own: Entry[] }) {
  const { t } = useLang();
  const n = stories.length + own.length, name = CATEGORIES.find(([id]) => id === category)?.[1];
  const occasion = OCCASIONS.find((o) => o === category), open = !q && (category === "community" || occasion);
  return (
    <main id="main" className="d-wrap pb-20">
      <h2 className="d-h2">{t(name ?? "Search the diary")}</h2>
      {q && <p role="status" className="d-pen mt-2">{t(n === 1 ? "1 page mentions “{q}”" : "{n} pages mention “{q}”", { n, q })}</p>}
      {n === 0 ? (
        <div className="blank-page mt-8">
          <p className="d-h3">{t(open ? "Nobody has written here yet" : "Nothing in the diary matches that")}</p>
          <p className="mt-2 max-w-md">{t(open ? "We'd rather leave it blank than make something up. The first page could be yours." : "Try another word, or look through everything.")}</p>
          {open ? <Link href={`/stories/share${occasion ? `?section=${occasion}` : ""}`} className="d-btn mt-6">{t("Write the first page")}</Link> : <Link href="/stories" className="d-btn mt-6">{t("Back to the whole diary")}</Link>}
        </div>
      ) : (
        <>
          {own.length > 0 && <ul className="finds">{own.map((e) => (
            <li key={e.slug}><Link href={`/stories/${e.slug}`}><Plate image={e.image} /><span><span className="d-h3 block">{t(e.title)}</span><span className="mt-2 block">{t(e.intro)}</span></span></Link></li>
          ))}</ul>}
          {stories.length > 0 && <div className="pasteboard mt-10">{stories.map((s) => <Pasted key={s.id} s={s} />)}</div>}
        </>
      )}
    </main>
  );
}

const Head = ({ title, children }: { title: string; children?: ReactNode }) => { const { t } = useLang(); return <><h2 className="d-h2">{t(title)}</h2>{children}</>; };

export function DiaryHome({ lead, recent, latest }: { lead: Story | null; recent: Story[]; latest: Partial<Record<string, Story>> }) {
  const { t } = useLang();
  const mine = useMine();
  const [first, ...tales] = only("tale"), rest = lead ? [first, ...tales] : tales;
  const behind = only("behind"), editions = only("edition");
  const words: Record<string, string> = { birthday: "Candles, cake, and whoever blew them out too early.", wedding: "The long day, the loud music, the quiet minute in between.", graduation: "Square hats, proud parents, flowers everywhere.", occasion: "New homes, reunions, goodbyes, and days with no name." };

  return (
    <main id="main">
      {/* featured */}
      <section className="d-wrap lead" aria-label={t("Featured story")}>
        <Link href={`/stories/${lead ? lead.id : first.slug}`} className="lead-art" tabIndex={-1} aria-hidden>
          {lead ? (lead.photos[0] ? <Snap photo={lead.photos[0]} alt="" className="lead-snap" /> : <span className="note">{short(lead.body, 260)}</span>)
            : <><Plate image={first.image} /><span className="lead-strip"><i className="d-tape" /><img src="/me/strip-bootey.png" alt="" width={439} height={1320} /></span></>}
        </Link>
        <div className="lead-text">
          <p className="d-pen">{t("Featured story")}</p>
          <h2 className="lead-title"><Link href={`/stories/${lead ? lead.id : first.slug}`}>{lead ? lead.title : t(first.title)}</Link></h2>
          <p className="d-lead dropcap mt-5">{lead ? short(lead.body, 260) : t(first.intro)}</p>
          {lead && <Byline s={lead} />}
          <Link href={`/stories/${lead ? lead.id : first.slug}`} className="d-link mt-6">{t("Read the story")}</Link>
        </div>
      </section>
      <section className="d-wrap tales-row" aria-label={t("Studio tales")}>
        {rest.slice(0, 3).map((e) => <article key={e.slug}><Link href={`/stories/${e.slug}`}><Plate image={e.image} /><h3 className="d-h3 mt-4">{t(e.title)}</h3></Link></article>)}
      </section>

      {/* community */}
      <section className="d-wrap d-gap">
        <Head title="Community stories" />
        {recent.length ? <><div className="pasteboard mt-9">{recent.map((s) => <Pasted key={s.id} s={s} />)}</div><Link href="/stories?section=community" className="d-link mt-10">{t("See all community stories")}</Link></> : (
          <div className="album">
            <div className="album-holes" aria-hidden><i /><i /><i /></div>
            <div><p className="d-lead">{t("These corners are waiting for real photographs. Nobody has pasted one in yet, and we won't pretend otherwise.")}</p>
              <Link href="/stories/share" className="d-link mt-5">{t("Paste in the first one")}</Link></div>
          </div>
        )}
      </section>

      {/* events */}
      <section className="d-wrap d-gap events">
        <div className="events-side"><Head title="Event diaries"><p className="d-lead mt-4">{t("One book for each kind of big day.")}</p></Head><img src="/art/ansom.webp" alt="" loading="lazy" className="events-art" /></div>
        <ul>{OCCASIONS.map((o) => { const s = latest[o]; return (
          <li key={o}><Link href={`/stories?section=${o}`}><span className="events-name">{t(SECTION_NAMES[o])}</span><span className="events-line">{s ? <>{t("Latest:")} {s.title}</> : t(words[o])}</span></Link></li>); })}</ul>
      </section>

      {/* behind */}
      <section className="behind d-gap"><div className="d-wrap">
        <div className="behind-head"><img src="/me/bootey-sticker.webp" alt="" width={586} height={547} /><div><Head title="Behind Bootey" /><p className="d-pen mt-1">{t("Notes from the person who builds it")}</p></div></div>
        <div className="behind-list">{behind.map((e) => <article key={e.slug}><h3 className="d-h3"><Link href={`/stories/${e.slug}`}>{t(e.title)}</Link></h3><p className="mt-3">{t(e.intro)}</p><Link href={`/stories/${e.slug}`} className="d-link mt-4" aria-label={`${t("Read on")}: ${t(e.title)}`}>{t("Read on")}</Link></article>)}</div>
      </div></section>

      {/* editions */}
      <section className="d-wrap d-gap">
        <Head title="Special editions"><p className="d-lead mt-3 max-w-xl">{t("New frame collections, and what they're about.")}</p></Head>
        <div className="editions">{editions.map((e) => (
          <article key={e.slug} className="edition">
            <Link href={`/stories/${e.slug}`} tabIndex={-1} aria-hidden className="edition-art">{e.frames!.slice(0, 3).map((f) => <img key={f} src={`/frames/small/${f}.webp`} alt="" loading="lazy" />)}</Link>
            <div><h3 className="d-h3"><Link href={`/stories/${e.slug}`}>{t(e.title)}</Link></h3><p className="mt-2">{t(e.intro)}</p><Link href={`/stories/${e.slug}`} className="d-link mt-4" aria-label={`${t("See the frames")}: ${t(e.title)}`}>{t("See the frames")}</Link></div>
          </article>
        ))}</div>
      </section>

      {/* letters */}
      <section className="d-wrap d-gap letters">
        <Link href="/letters/new" tabIndex={-1} aria-hidden className="letters-art"><img src="/art/love-letter.webp" alt="" width={633} height={428} loading="lazy" /></Link>
        <div><Head title="Memory letters" /><p className="d-lead mt-4">{t("Some things are only for one person. Write them a letter, tuck a photo inside, and send it with a private link.")}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3"><Link href="/letters/new" className="d-btn">{t("Write a letter")}</Link>{mine.some((m) => m.kind === "letter") && <Link href="/letters/new#mine" className="d-link">{t("Letters you've written")}</Link>}</div></div>
      </section>

      {/* share */}
      <section className="d-wrap d-gap closing">
        <h2 className="closing-title">{t("What’s the story behind yours?")}</h2>
        <p className="d-lead mt-5 max-w-lg">{t("It's private unless you say so, and you can take it back any time.")}</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3"><Link href="/stories/share" className="d-btn">{t("Share your story")}</Link>{mine.some((m) => m.kind === "story") && <Link href="/stories/share#mine" className="d-link">{t("Pages you've written")}</Link>}</div>
      </section>
    </main>
  );
}
