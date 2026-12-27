import { getPhoto } from "@/lib/server/diary";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const data = await getPhoto((await params).id, new URL(req.url).searchParams.get("key") ?? "");
  if (!data) return new Response(null, { status: 404, headers: { "cache-control": "no-store" } });
  // never kept in shared caches: a page can be made private again at any moment
  return new Response(new Uint8Array(data), { headers: { "content-type": "image/webp", "cache-control": "private, no-cache", "x-content-type-options": "nosniff", "x-robots-tag": "noindex" } });
}
