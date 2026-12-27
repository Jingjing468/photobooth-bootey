import type { Metadata } from "next";
import { ShareStory } from "@/components/diary/Write";
import { SECTIONS } from "@/lib/diary";
export const metadata: Metadata = { title: "Share your story" };
export default async function Page({ searchParams }: { searchParams: Promise<{ section?: string | string[] }> }) {
  const { section } = await searchParams;
  return <ShareStory start={SECTIONS.find((s) => s === section)} />;
}
