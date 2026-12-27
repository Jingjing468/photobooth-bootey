"use client";
import { useCallback, useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { ask } from "@/lib/mine";
import type { Visits } from "@/lib/visits";

const SPANS = [["today", "Today"], ["week", "Last 7 days"], ["month", "Last 30 days"], ["all", "Since the start"]] as const;

export function Visitors({ onOut }: { onOut: () => void }) {
  const { t, lang } = useLang();
  const [v, setV] = useState<Visits | null>(null), [error, setError] = useState(""), [at, setAt] = useState<number | null>(null);
  const load = useCallback(async () => {
    const r = await ask<Visits>("/api/admin/visits", { cache: "no-store" });
    if (r.data) { setV(r.data); setError(""); } else if (r.status === 401) onOut(); else setError(r.error!);
  }, [onOut]);
  useEffect(() => { load(); const again = setInterval(() => { if (document.visibilityState === "visible") load(); }, 30_000); return () => clearInterval(again); }, [load]);
  if (!v) return <p role={error ? "alert" : "status"} className="d-lead mt-8">{t(error || "Counting…")}</p>;

  const day = (d: string, long = false) => new Date(`${d}T00:00:00Z`).toLocaleDateString(lang === "km" ? "km-KH" : "en-GB", { day: "numeric", month: long ? "long" : "short", timeZone: "UTC" });
  const most = Math.max(...v.days.map((d) => d.people)), step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000].find((s) => s * 4 >= most) ?? Math.ceil(most / 4), top = step * Math.max(2, Math.ceil(most / step));
  const lines = Array.from({ length: top / step + 1 }, (_, i) => i * step), shown = at === null ? null : v.days[at];
  return (
    <div className="visitors">
      <p className="mt-6"><span className="visit-dot" data-on={v.now > 0} aria-hidden /> {v.now ? t("{n} here now", { n: v.now }) : t("Nobody is here right now")}</p>
      {error && <p role="alert" className="d-error mt-3">{t(error)}</p>}
      <dl className="visit-tiles">
        {SPANS.map(([id, name]) => <div key={id}><dt>{t(name)}</dt><dd><strong>{v[id].people.toLocaleString("en")}</strong> {t(v[id].people === 1 ? "person came" : "people came")}<span>{t("Took photos: {n}", { n: v[id].players })}</span><span>{t("Prints kept: {n}", { n: v[id].kept })}</span></dd></div>)}
      </dl>

      <h2 className="d-h2 mt-12" id="by-day">{t("People each day")}</h2>
      <p className="d-small mt-1">{t("The last 14 days, Cambodia time")}</p>
      <div className="visit-chart" role="group" aria-labelledby="by-day" onPointerLeave={() => setAt(null)}>
        <div className="visit-lines" aria-hidden>{lines.map((n) => <i key={n} style={{ bottom: `${(n / top) * 100}%` }}><span>{n.toLocaleString("en")}</span></i>)}</div>
        <div className="visit-bars">
          {v.days.map((d, i) => (
            <button key={d.day} type="button" onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} onClick={() => setAt(i)} data-on={at === i} aria-label={`${day(d.day, true)}: ${t("People: {n}", { n: d.people })}, ${t("Took photos: {n}", { n: d.players })}`}>
              {d.people > 0 && <i style={{ height: `${(d.people / top) * 100}%` }} />}
            </button>
          ))}
          {shown && <div className="visit-tip" aria-hidden style={{ left: `clamp(80px, ${((at! + .5) / 14) * 100}%, calc(100% - 80px))` }}><strong>{t("People: {n}", { n: shown.people })}</strong><span>{t("Took photos: {n}", { n: shown.players })}</span><span>{day(shown.day, true)}</span></div>}
        </div>
        <div className="visit-days" aria-hidden>{v.days.map((d, i) => <span key={d.day}>{(13 - i) % 4 === 0 ? (i === 13 ? t("Today") : day(d.day)) : ""}</span>)}</div>
      </div>
      <details className="mt-6"><summary className="d-link cursor-pointer">{t("See it as a list")}</summary>
        <table className="visit-table"><thead><tr><th scope="col">{t("Day")}</th><th scope="col">{t("People")}</th><th scope="col">{t("Took photos")}</th></tr></thead><tbody>{[...v.days].reverse().map((d) => <tr key={d.day}><th scope="row">{day(d.day, true)}</th><td>{d.people}</td><td>{d.players}</td></tr>)}</tbody></table>
      </details>
      <p className="d-small mt-8 max-w-xl">{t("One phone or computer counts as one person, so somebody who uses both is counted twice. We never keep names, addresses or photos, and your own visits from this browser aren't counted.")}</p>
    </div>
  );
}
