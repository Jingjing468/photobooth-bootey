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
async function Inside({ category, q }: { category?: Category; q: string }) {
  await connection();
  if (category || q) {
    const visitors = !category || category === "community" || (OCCASIONS as readonly string[]).includes(category);
    return <Results category={category} q={q} stories={visitors ? published({ category, q }) : []} own={findEntries(category, q)} />;
  }
  const lead = featured();
  return <DiaryHome lead={lead} recent={published({ limit: 6 }).filter((s) => s.id !== lead?.id).slice(0, 5)} latest={Object.fromEntries(OCCASIONS.map((o) => [o, published({ category: o, limit: 1 })[0]]))} />;
}
