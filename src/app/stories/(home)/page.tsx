import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Waiting } from "@/components/diary/Closed";
import { DiaryHome, Masthead, Results } from "@/components/diary/Home";
import { findEntries } from "@/content/diary";
import { isCategory, OCCASIONS, type Category } from "@/lib/diary";
import { featured, published } from "@/lib/server/diary";

export const metadata: Metadata = { title: "The Bootey Diaries", description: "Behind every photograph, there's a little story worth telling." };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  const p = await searchParams;
  const category = isCategory(p.section) ? p.section : undefined, q = typeof p.q === "string" ? p.q.trim().slice(0, 80) : "";
  return <><Masthead category={category} q={q} /><Suspense key={`${category} ${q}`} fallback={<Waiting />}><Inside category={category} q={q} /></Suspense></>;
}
/** When the database is away, the diary still opens with the stories that come with the site. */
const or = <T,>(none: T) => (e: unknown) => { console.error(e); return none; };
async function Inside({ category, q }: { category?: Category; q: string }) {
  await connection();
  if (category || q) {
    const visitors = !category || category === "community" || (OCCASIONS as readonly string[]).includes(category);
    return <Results category={category} q={q} stories={visitors ? await published({ category, q }).catch(or([])) : []} own={findEntries(category, q)} />;
  }
  const [lead, recent, latest] = await Promise.all([featured().catch(or(null)), published({ limit: 6 }).catch(or([])), Promise.all(OCCASIONS.map(async (o) => [o, (await published({ category: o, limit: 1 }).catch(or([])))[0]] as const))]);
  return <DiaryHome lead={lead} recent={recent.filter((s) => s.id !== lead?.id).slice(0, 5)} latest={Object.fromEntries(latest)} />;
}
