import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReadLetter } from "@/components/diary/Read";
import { getLetter } from "@/lib/server/diary";
export const metadata: Metadata = { title: "A letter for you", robots: { index: false, follow: false }, referrer: "same-origin" };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const l = await getLetter((await params).token);
  if (!l) notFound();
  return <ReadLetter l={l} />;
}
