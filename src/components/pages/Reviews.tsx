"use client";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LIMITS, type Review } from "@/lib/diary";
import { useLang } from "@/lib/i18n";
import { addMine, ask, dropMine, json, useMine } from "@/lib/mine";

function Hearts({ n }: { n: number }) {
  const { t } = useLang();
  return <span role="img" aria-label={t("{n} out of 5 hearts", { n })} className="hearts">{[1, 2, 3, 4, 5].map((i) => <Heart key={i} size={17} data-on={i <= n || undefined} />)}</span>;
}

/** What visitors said. A new review shows only to its writer while it waits for the admin (only ones with links do). */
export function Reviews({ reviews }: { reviews: Review[] }) {
  const { t } = useLang();
  const router = useRouter();
  const mine = useMine().filter((m) => m.kind === "review");
  const [hearts, setHearts] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState(""), [sent, setSent] = useState("");
  const waiting = mine.filter((m) => !reviews.some((r) => r.id === m.id));

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget, form = new FormData(el);
    if (!hearts) return setError("Tap the hearts to choose how many.");
    setBusy(true); setError("");
    const r = await ask<{ id: string; owner: string; status: string }>("/api/reviews", { method: "POST", body: form });
    setBusy(false);
    if (!r.data) return setError(r.error);
    addMine({ kind: "review", id: r.data.id, key: "", owner: r.data.owner, title: String(form.get("body")).trim() });
    el.reset(); setHearts(0); setSent(r.data.status); router.refresh();
  };
  const remove = async (id: string) => {
    const m = mine.find((x) => x.id === id);
    if (!m) return;
    setBusy(true); setError("");
    const r = await ask(`/api/reviews/${id}`, json("DELETE", undefined, m.owner));
    setBusy(false);
    if (r.data || r.status === 404) { dropMine(id); setSent(""); router.refresh(); } else setError(r.error!);
  };
  const Remove = ({ id }: { id: string }) => <button type="button" disabled={busy} onClick={() => remove(id)} className="mt-1 min-h-11 text-[15px] font-bold text-accent underline underline-offset-4">{t("Delete my review")}</button>;

  return (
    <section id="reviews" className="mt-5">
      <div className="paper review-card">
        <div className="review-side">
          <h2 className="h2">{t("What people say")}</h2>
          <p className="review-bubble">{t(reviews.length ? "How was it? Tell me everything." : "No reviews yet. Yours can be the first.")}</p>
          <img src="/me/bootey-sticker.webp" alt="" width={586} height={547} />
        </div>
        <form onSubmit={send} className="review-form">
          <fieldset><legend className="font-label text-xl font-bold">{t("How was it?")}</legend>
            <div className="hearts hearts-pick">{[1, 2, 3, 4, 5].map((i) => <label key={i}><input type="radio" name="hearts" value={i} checked={hearts === i} onChange={() => { setHearts(i); setError(""); setSent(""); }} aria-label={t("{n} out of 5 hearts", { n: i })} className="sr-only" /><Heart size={42} strokeWidth={1.6} data-on={i <= hearts || undefined} /></label>)}</div>
          </fieldset>
          <label className="block font-bold">{t("Your review")}<textarea name="body" required minLength={3} maxLength={LIMITS.review} rows={3} className="field mt-1 font-normal" /></label>
          <label className="block font-bold">{t("Name to show (you can leave it empty)")}<input name="name" maxLength={LIMITS.name} autoComplete="nickname" className="field mt-1 font-normal" /></label>
          {error && <p role="alert" className="font-bold text-accent">{t(error)}</p>}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3"><button className="btn" disabled={busy}>{t(busy ? "Sending…" : "Send my review")}</button>
            <p role="status" className="min-w-52 flex-1 text-[15px] text-muted">{t(sent === "published" ? "Thank you! Your review is on the page now." : sent ? "Thank you! Reviews with links are read first, so it will show a little later." : "Your review shows here right away, and everybody can see it.")}</p></div>
        </form>
      </div>
      {reviews.length + waiting.length > 0 && <ul className="review-wall">
        {waiting.map((m) => <li key={m.id} className="review review-wait"><p>{m.title}</p><p className="mt-3 text-[15px] text-muted">{t("Your review. Only you can see it here for now.")}</p><Remove id={m.id} /></li>)}
        {reviews.map((r) => <li key={r.id} className="review"><Hearts n={r.hearts} /><p className="mt-2">{r.body}</p>{r.name && <p className="mt-3 font-bold">{r.name}</p>}{mine.some((m) => m.id === r.id) && <Remove id={r.id} />}</li>)}
      </ul>}
    </section>
  );
}
