import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ReadEntry, ReadStory } from "@/components/diary/Read";
import { entry } from "@/content/diary";
import { getStory } from "@/lib/server/diary";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ key?: string | string[] }> };
const find = cache((id: string, key?: string) => getStory(id, key));
const read = async ({ params, searchParams }: Props) => { const { slug } = await params, { key } = await searchParams, k = typeof key === "string" ? key : undefined; return { e: entry(slug), s: entry(slug) ? null : await find(slug, k), k }; };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { e, s } = await read(props);
  if (e) return { title: e.title, description: e.intro, openGraph: { title: e.title, description: e.intro, images: [e.image.src] } };
  if (s?.status === "published") return { title: s.title, description: s.body.slice(0, 150) };
  // the secret link must not travel to other sites or into search engines
  return { title: s ? "A private page" : "The Bootey Diaries", robots: { index: false, follow: false }, referrer: "same-origin" };
}
export default async function Page(props: Props) {
  const { e, s, k } = await read(props);
  if (e) return <ReadEntry e={e} />;
  if (!s) notFound();
  return <ReadStory s={s} link={`/stories/${s.id}${s.status === "published" ? "" : `?key=${k}`}`} />;
}
