import { hello } from "@/content/event";
import { useLang } from "@/lib/i18n";

const HEART = "M20 34C11 27 3 20 4 12C5 5 14 3 19 12C22 4 33 2 35 11C37 20 28 28 18 36";
const SPARK = "M10 0C10.700 6.500 13.500 9.300 20 10C13.500 10.700 10.700 13.500 10 20C9.300 13.500 6.500 10.700 0 10C6.500 9.300 9.300 6.500 10 0Z";

/** Bootey the sticker, beside the letter. Only shown while the letter is being read. */
export function LetterScene({ open }: { open: boolean }) {
  const { t } = useLang();
  return (
    <div className="hello" inert={!open}>
      <div className="hello-in">
        <h2 className="hello-title">{t(hello.title)}</h2>
        <p className="hello-line">{t(hello.line)}</p>
        <img className="hello-sticker" src="/me/bootey-sticker.webp" alt="A sticker of a girl with wavy brown hair, a pink gingham headscarf and pink glasses, pouting" width={586} height={547} />
        <p className="hello-body">{t(hello.body)}</p>
        <p className="hello-sign">{t(hello.sign)}</p>
        {[1, 2, 3].map((n) => <svg key={n} aria-hidden className={`hello-heart heart-${n}`} viewBox="0 0 40 40"><path d={HEART} pathLength={1} /></svg>)}
        {[1, 2, 3].map((n) => <svg key={n} aria-hidden className={`hello-spark spark-${n}`} viewBox="0 0 20 20"><path d={SPARK} /></svg>)}
      </div>
    </div>
  );
}
