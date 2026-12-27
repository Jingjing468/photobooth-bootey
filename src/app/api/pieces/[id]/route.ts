import { pieceFile } from "@/lib/server/shop";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const data = await pieceFile((await params).id, new URL(req.url).searchParams.has("small"));
  if (!data) return new Response(null, { status: 404, headers: { "cache-control": "no-store" } });
  // the address changes whenever the picture does
  return new Response(new Uint8Array(data), { headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}
