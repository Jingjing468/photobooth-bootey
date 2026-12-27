"use client";
import { Camera } from "lucide-react";
import Link from "next/link";
import { Socials } from "@/components/ui/Footer";
import { event, letter } from "@/content/event";
import type { Review } from "@/lib/diary";
import { useLang } from "@/lib/i18n";
import { Reviews } from "./Reviews";

const STEPS = [
  ["Pick a frame", "There are cute ones, Khmer ones and plain ones."],
  ["Strike a pose", "You get a countdown before every photo."],
  ["Decorate it", "Retake any you don't like, then add stickers and words."],
  ["Keep it", "Download your print, or pin it to the gallery."],
];
const MORE = [
  ["/studio?frame=km-angkor", "/frames/small/km-angkor.webp", "Khmer frames", "Angkor, silk, lotus, and a whole durian farm."],
  ["/stories", "/stickers/patch-p.webp", "The Bootey Diaries", "The little stories behind the photographs."],
  ["/letters/new", "/art/love-letter.webp", "Memory letters", "Tuck a photo inside and send it to one person."],
];
const PRIVACY = [
  ["Gallery photos stay with you.", "They're kept in this browser and never uploaded. On a shared laptop, the next person can see them too."],
  ["Stories and letters are private.", "They're kept on the studio's server. Nobody sees a story without its link unless you ask to publish it."],
  ["You can take them back.", "Delete a story, letter or review any time from the browser you wrote it in."],
  ["We only count how many people come.", "A random number in your browser helps us count you once. It says nothing about who you are."],
];

export function About({ reviews }: { reviews: Review[] }) {
  const { t } = useLang();
  return (
    <main id="main" className="about px-3 pb-10 pt-8 sm:px-5 sm:pt-10">
      <section className="paper about-hello">
        <div>
          <h1 className="about-title">{t("Hi, I’m Bootey")}</h1>
          <p className="about-line">{t("Bootey is more than just a photobooth. It's a little home for your memories.")}</p>
          <p className="mt-4 text-lg">{t("This is my little photobooth from Phnom Penh. Squeeze in with your friends, take a strip of photos, put it in a cute frame and make it yours.")}</p>
          <p className="mt-3 text-lg">{t(letter.body)}</p>
          {event.date && <p className="mt-3 text-lg font-bold">{[event.date, event.time, event.place].filter(Boolean).join(", ")}</p>}
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Link href="/studio" className="btn"><Camera size={18} /> {t("Let's take some photos")}</Link><div className="[&>ul]:mt-0"><Socials /></div></div>
        </div>
        <div className="about-me" aria-hidden><span><i className="tape" /><img src="/me/strip-bootey.png" alt="" width={439} height={1320} /></span><img src="/me/bootey-sticker.webp" alt="" width={586} height={547} className="about-girl" /></div>
      </section>

      <section className="paper about-card">
        <h2 className="h2 text-center">{t("How it works")}</h2>
        <ol className="steps">{STEPS.map(([title, text]) => <li key={title}><h3>{t(title)}</h3><p>{t(text)}</p></li>)}</ol>
      </section>

      <section className="paper about-card about-more">
        <h2 className="h2">{t("More to find here")}</h2>
        <ul>{MORE.map(([href, src, title, text]) => <li key={href}><Link href={href}><span><img src={src} alt="" loading="lazy" /></span><span><strong>{t(title)}</strong><span>{t(text)}</span></span></Link></li>)}</ul>
      </section>

      <Reviews reviews={reviews} />

      <section className="paper about-card about-safe">
        <h2 className="h2">{t("Where your photos go")}</h2>
        <dl>{PRIVACY.map(([a, b]) => <div key={a}><dt>{t(a)}</dt><dd>{t(b)}</dd></div>)}</dl>
      </section>
    </main>
  );
}
