"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Download, LoaderCircle, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { download, fileName } from "@/lib/compose";
import { useLang, type Lang } from "@/lib/i18n";
import { usePhotos, type PhotoView } from "@/lib/usePhotos";

/** Written out here because some browsers have no Khmer month names. */
const KM_MONTHS = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];
const date = (at: number, lang: Lang, parts: Intl.DateTimeFormatOptions) => {
  const d = new Date(at);
  if (lang !== "km") return d.toLocaleDateString("en-GB", parts);
  return [parts.day && d.getDate(), KM_MONTHS[d.getMonth()], parts.year && d.getFullYear()].filter(Boolean).join(" ");
};
const day = (at: number, lang: Lang) => date(at, lang, { day: "numeric", month: "long", year: "numeric" });
const month = (at: number, lang: Lang) => date(at, lang, { month: "long", year: "numeric" });

const rise = (i: number) => ({ initial: { opacity: 0, y: 26 }, animate: { opacity: 1, y: 0 }, transition: { type: "spring" as const, stiffness: 90, damping: 18, delay: i * 0.08 } });

/** What the page shows before anything is saved: three calm tiles that fill the screen. The photos live in public/me. */
function Welcome() {
  const { t } = useLang();
  return (
    <div className="tiles mx-auto max-w-[1120px]">
      <motion.header {...rise(0)} className="tile tile-main">
        <div className="relative z-10">
          <h1 className="tile-title">{t("The memory wall")}</h1>
          <p className="mt-4 max-w-sm text-lg text-muted">{t("I went first. Your turn!")}</p>
          <Link href="/studio" className="btn mt-7 text-lg"><Camera size={20} /> {t("Take our first photos")}</Link>
        </div>
        <p className="tile-note"><Lock size={14} className="shrink-0" /> {t("Saved only on this device, never uploaded.")}</p>
        <img src="/me/bootey-sticker.webp" alt="" width={586} height={547} className="tile-girl" />
      </motion.header>
      <motion.div {...rise(1)} className="tile tile-strip"><img src="/me/strip-bootey.png" alt={t("A photo strip of Bootey")} width={439} height={1320} /></motion.div>
      <motion.div {...rise(2)} className="tile tile-yours"><Link href="/studio">
        <span className="blank" aria-hidden><i /><i><Plus /></i><i /><i /></span>{t("Yours goes here")}
      </Link></motion.div>
    </div>
  );
}

export function Gallery() {
  const { lang, t } = useLang();
  const { photos, error, remove, rename } = usePhotos();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = photos?.find((p) => p.id === openId);
  const months = useMemo(() => {
    const groups = new Map<string, PhotoView[]>();
    photos?.forEach((p) => { const m = month(p.createdAt, lang); groups.set(m, [...(groups.get(m) ?? []), p]); });
    return [...groups];
  }, [photos, lang]);
  const some = !!photos?.length;

  return (
    <main id="main" className="px-3 pb-10 pt-6 sm:px-5 sm:pt-8">
      {photos && !some ? <Welcome /> : <div className="wall mx-auto max-w-[1120px]">
        <header className="px-5 pt-12 text-center sm:pt-16">
          <h1 className="wall-title">{t("The memory wall")}</h1>
          <p className="mx-auto mt-4 max-w-lg text-balance text-lg text-muted">{t("Every silly face, kept in one place.")}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/studio" className="btn text-lg"><Camera size={20} /> {t("Take more photos")}</Link>
          </div>
          <p className="mt-5 inline-flex items-center gap-2 text-sm text-muted"><Lock size={14} className="shrink-0" /> {t("Saved only on this device, never uploaded.")}</p>
        </header>

        {error && <p role="alert" className="mx-auto my-12 max-w-md rounded-3xl bg-blush p-6 text-center">{t("This browser won't let us open the gallery. That usually happens in a private window. You can still take photos and download them.")}</p>}
        {!photos && !error && <p role="status" className="flex min-h-80 items-center justify-center gap-2 font-label text-xl font-bold"><LoaderCircle className="animate-spin" /> {t("Unpacking the album…")}</p>}
        {some && months.map(([name, list]) => (
          <section key={name} aria-label={name} className="px-4 pb-4 pt-12 last:pb-14 sm:px-10">
            <h2 className="flex items-center gap-4 font-label text-xl font-bold after:h-px after:flex-1 after:bg-line">{name} <span className="rounded-full bg-blush px-3 py-0.5 text-sm text-accent">{list.length}</span></h2>
            <ul className="mt-7 flex flex-wrap gap-x-4 gap-y-9 max-sm:justify-center sm:gap-x-7">
              <AnimatePresence>
                {list.map((p, i) => (
                  <motion.li key={p.id} layout className="group max-w-full" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ type: "spring", stiffness: 150, damping: 20, delay: Math.min(i, 8) * 0.05 }}>
                    <button onClick={() => setOpenId(p.id)} aria-label={t("Open “{caption}”, {day}", { caption: p.caption, day: day(p.createdAt, lang) })} className="block max-w-full text-left">
                      <img src={p.url} alt="" width={p.w} height={p.h} className={`w-auto max-w-full rounded-xl shadow-[0_18px_34px_-18px_rgb(120_40_60/.65),0_0_0_1px_rgb(120_40_60/.07)] transition duration-300 group-hover:-translate-y-2 group-hover:-rotate-1 ${p.w > p.h ? "h-auto sm:!h-64" : "h-80 sm:h-[400px]"}`} />
                      {/* contain: a long caption must not make a thin strip wider */}
                      <span className="mt-3.5 block truncate font-label font-bold leading-6 [contain:inline-size]">{p.caption}</span>
                      <span className="block truncate text-sm text-muted [contain:inline-size]">{date(p.createdAt, lang, { day: "numeric", month: "short" })}</span>
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </section>
        ))}
      </div>}
      {open && <Viewer key={open.id} photo={open} onClose={() => setOpenId(null)} onDelete={remove} onRename={rename} />}
    </main>
  );
}

function Viewer({ photo, onClose, onDelete, onRename }: { photo: PhotoView; onClose: () => void; onDelete: (id: string) => Promise<void>; onRename: (p: PhotoView, c: string) => Promise<void> }) {
  const { lang, t } = useLang();
  const [ask, setAsk] = useState(false);
  const [caption, setCaption] = useState(photo.caption);
  const [note, setNote] = useState("");
  const del = async () => { try { await onDelete(photo.id); onClose(); } catch { setNote("It couldn't be deleted. Please try again."); setAsk(false); } };
  return (
    <Dialog label={t("Photo: {caption}", { caption: photo.caption })} onClose={onClose} className="p-5 pt-16 sm:p-8 sm:pr-20">
      <div className="flex flex-col items-center gap-8 md:flex-row">
        <img src={photo.url} alt={t("Your print, {caption}", { caption: photo.caption })} className="max-h-[56svh] max-w-full rounded-xl shadow-xl md:max-h-[80svh]" />
        <div className="w-64 max-w-full">
          <form onSubmit={async (e) => { e.preventDefault(); try { await onRename(photo, caption.trim() || "our little memory"); setNote("Caption saved."); } catch { setNote("The caption couldn't be saved."); } }}>
            <label htmlFor="cap" className="mb-1 flex items-center gap-2 font-label text-sm font-bold"><Pencil size={14} /> {t("Caption")}</label>
            <input id="cap" className="field font-bold" maxLength={40} value={caption} onChange={(e) => { setCaption(e.target.value); setNote(""); }} />
            {caption !== photo.caption && <button className="btn btn-soft mt-3 w-full">{t("Save caption")}</button>}
          </form>
          <p className="mt-3 text-sm">{day(photo.createdAt, lang)}</p>
          <div className="mt-6 flex flex-col gap-4">
            <button className="btn" onClick={() => download(photo.blob, fileName(photo.createdAt))}><Download size={18} /> {t("Download PNG")}</button>
            {ask ? (
              <div role="alertdialog" aria-label={t("Delete this photo?")} className="rounded-2xl bg-blush p-4 text-center">
                <p className="mb-3 font-bold">{t("Delete it for good? There's no other copy.")}</p>
                <div className="flex justify-center gap-3"><button autoFocus className="btn btn-soft !px-4" onClick={() => setAsk(false)}>{t("Keep it")}</button><button className="btn !px-4" onClick={del}>{t("Delete")}</button></div>
              </div>
            ) : <button className="btn btn-soft" onClick={() => setAsk(true)}><Trash2 size={18} /> {t("Delete")}</button>}
          </div>
          <p role="status" className="mt-3 min-h-6 text-sm font-bold">{note && t(note)}</p>
        </div>
      </div>
    </Dialog>
  );
}
