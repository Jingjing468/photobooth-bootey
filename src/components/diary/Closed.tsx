"use client";
import Link from "next/link";
import { useLang } from "@/lib/i18n";
/** For a page that can't be shown. The same words whether it is private or gone, so nobody learns which. */
export function Closed({ title, text, retry }: { title: string; text: string; retry?: () => void }) {
  const { t } = useLang();
  return <main id="main" className="d-page"><div className="blank-page"><h1 className="d-h1">{t(title)}</h1><p className="d-lead mt-4 max-w-md">{t(text)}</p><div className="mt-7 flex flex-wrap items-center gap-6">{retry && <button className="d-btn" onClick={retry}>{t("Try again")}</button>}<Link href="/stories" className={retry ? "d-link" : "d-btn"}>{t("Back to the whole diary")}</Link></div></div></main>;
}
export const Waiting = () => { const { t } = useLang(); return <main id="main" className="d-wrap waiting" role="status"><span className="sr-only">{t("Opening the diary…")}</span><i /><i /><i /></main>; };
