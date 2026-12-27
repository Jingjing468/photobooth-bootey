"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Status } from "@/lib/diary";
import { useLang } from "@/lib/i18n";
import { ask, dropMine, json, pathOf, useMine, type Mine as Item } from "@/lib/mine";
import { ShareLink } from "./bits";

const SAYS: Record<Status, string> = { private: "Private", pending: "Waiting to be read", published: "In the diary", declined: "Not published. Still private." };

/** What this visitor has written, kept by this browser. */
export function Mine({ kind }: { kind: Item["kind"] }) {
  const { t } = useLang();
  const list = useMine().filter((m) => m.kind === kind);
  if (!list.length) return null;
  return (
    <section id="mine" className="mine">
      <h2 className="d-h3">{t(kind === "letter" ? "Letters you've written" : "Pages you've written")}</h2>
      <p className="d-small mt-1">{t("This browser remembers them. Clearing its data forgets them, so keep the links somewhere safe.")}</p>
      <ul className="mt-4">{list.map((m) => <Row key={m.id} m={m} />)}</ul>
    </section>
  );
}
function Row({ m }: { m: Item }) {
  const { t } = useLang();
  const [status, setStatus] = useState<Status | "gone">();
  const [sure, setSure] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => {
    if (m.kind === "story") ask<{ status: Status }>(`/api/stories/${m.id}`, json("GET", undefined, m.owner)).then((r) => (r.data ? setStatus(r.data.status) : r.status === 404 && setStatus("gone")));
  }, [m]);
  const remove = async () => {
    if (!sure) return setSure(true);
    setBusy(true);
    const r = status === "gone" ? { data: 1, status: 200 } : await ask(`/api/${m.kind === "letter" ? "letters" : "stories"}/${m.id}`, json("DELETE", undefined, m.owner));
    if (r.data || r.status === 404) dropMine(m.id); else { setError((r as { error: string }).error); setBusy(false); setSure(false); }
  };
  return (
    <li className="mine-row">
      <div>{status === "gone" ? <span>{m.title}</span> : <Link href={pathOf(m)} className="underline-offset-4 hover:underline">{m.kind === "letter" ? t("To {name}", { name: m.title }) : m.title}</Link>}
        {status && <span className="d-small block">{t(status === "gone" ? "This page was removed" : SAYS[status])}</span>}
        {error && <span role="alert" className="d-error block">{t(error)}</span>}</div>
      <div className="flex items-start gap-5">{status !== "gone" && <ShareLink path={pathOf(m)} title={m.title} label="Copy or share link" />}
        <button type="button" className="d-link" disabled={busy} onClick={remove} onBlur={() => setSure(false)}>{t(sure ? "Yes, delete it for good" : "Delete")}</button></div>
    </li>
  );
}
